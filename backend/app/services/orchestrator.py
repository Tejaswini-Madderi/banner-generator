import logging
import time
from datetime import datetime, timezone

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.schemas import (
    ABResult,
    BannerVariant,
    CampaignInput,
    GenerationResult,
    InsightData,
    PsychologyTrigger,
    TimelineEntry,
)
from app.services.psychology import (
    PsychologyContext,
    TextVariant,
    build_psychology_context,
    detect_weaknesses,
    predict_ab_engagement,
    score_banner,
)
from app.services.text_generator import generate_text
from app.services.image_service import build_image_prompt, parallel_generate_images
from app.db.models import CampaignHistory

logger = logging.getLogger(__name__)

_VARIANT_IDS = ["bold", "minimal", "luxury"]

_GRADIENT_STYLES: dict[str, str] = {
    "bold":    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    "minimal": "linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)",
    "luxury":  "linear-gradient(135deg, #0c0c0c 0%, #1a1a2e 50%, #16213e 100%)",
}

_VARIANT_LABELS: dict[str, str] = {
    "bold":    "Bold",
    "minimal": "Minimal",
    "luxury":  "Luxury",
}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _start_step() -> float:
    return time.monotonic()


def _end_step(start: float) -> int:
    return int((time.monotonic() - start) * 1000)


async def orchestrate(
    input: CampaignInput,
    user_id: int,
    db: AsyncSession,
) -> GenerationResult:
    timeline_entries: list[TimelineEntry] = []

    # -----------------------------------------------------------------------
    # Step 1 — Build psychology context
    # -----------------------------------------------------------------------
    step_start_dt = _now()
    step_start = _start_step()

    psych_context: PsychologyContext = build_psychology_context(
        input.tone, input.audience, input.emotion
    )

    timeline_entries.append(TimelineEntry(
        step_id="psychology",
        label="Analyzing audience...",
        started_at=step_start_dt,
        duration_ms=_end_step(step_start),
    ))

    # -----------------------------------------------------------------------
    # Step 2 — Generate text for each variant
    # -----------------------------------------------------------------------
    step_start_dt = _now()
    step_start = _start_step()

    texts: dict[str, TextVariant] = {}
    for variant_id in _VARIANT_IDS:
        style_rules = {
            "variant_id":     variant_id,
            "headline_style": variant_id,
            "cta_style":      variant_id,
            "subtext_style":  variant_id,
        }
        texts[variant_id] = generate_text(input.campaign_name, style_rules, psych_context)

    timeline_entries.append(TimelineEntry(
        step_id="text_generation",
        label="Understanding platform...",
        started_at=step_start_dt,
        duration_ms=_end_step(step_start),
    ))

    # -----------------------------------------------------------------------
    # Step 3 — Build image prompts and generate images in parallel
    # -----------------------------------------------------------------------
    step_start_dt = _now()
    step_start = _start_step()

    prompts: dict[str, str] = {
        v: build_image_prompt(input, v, psych_context) for v in _VARIANT_IDS
    }
    image_urls: list[str] = await parallel_generate_images(
        [prompts["bold"], prompts["minimal"], prompts["luxury"]]
    )

    timeline_entries.append(TimelineEntry(
        step_id="image_generation",
        label="Generating visuals...",
        started_at=step_start_dt,
        duration_ms=_end_step(step_start),
    ))

    # -----------------------------------------------------------------------
    # Step 4 — Score, detect weaknesses, predict A/B engagement
    # -----------------------------------------------------------------------
    step_start_dt = _now()
    step_start = _start_step()

    scores: dict[str, int] = {}
    breakdowns = {}
    weaknesses_map: dict[str, list[str]] = {}
    ab_predictions: dict[str, float] = {}

    for i, variant_id in enumerate(_VARIANT_IDS):
        score, breakdown = score_banner(texts[variant_id], image_urls[i], input, psych_context)
        scores[variant_id] = score
        breakdowns[variant_id] = breakdown
        weaknesses_map[variant_id] = detect_weaknesses(texts[variant_id], input)
        ab_predictions[variant_id] = predict_ab_engagement(score, input.platform)

    timeline_entries.append(TimelineEntry(
        step_id="psychology_scoring",
        label="Applying psychology triggers...",
        started_at=step_start_dt,
        duration_ms=_end_step(step_start),
    ))

    # -----------------------------------------------------------------------
    # Step 5 — Assemble BannerVariant objects
    # -----------------------------------------------------------------------
    step_start_dt = _now()
    step_start = _start_step()

    banners: list[BannerVariant] = []
    for i, variant_id in enumerate(_VARIANT_IDS):
        text = texts[variant_id]
        banners.append(BannerVariant(
            variant_id=variant_id,
            headline=text.headline,
            subtext=text.subtext,
            cta_text=text.cta_text,
            image_url=image_urls[i],
            image_prompt=prompts[variant_id],
            gradient_style=_GRADIENT_STYLES[variant_id],
            score=scores[variant_id],
            ab_prediction=ab_predictions[variant_id],
            weaknesses=weaknesses_map[variant_id],
            score_breakdown=breakdowns[variant_id],
            image_source="placeholder",
        ))

    timeline_entries.append(TimelineEntry(
        step_id="assembly",
        label="Optimizing for engagement...",
        started_at=step_start_dt,
        duration_ms=_end_step(step_start),
    ))

    # -----------------------------------------------------------------------
    # Step 6 — Build InsightData
    # -----------------------------------------------------------------------
    overall_score = max(scores.values())

    all_weaknesses: list[str] = []
    seen: set[str] = set()
    for v in _VARIANT_IDS:
        for w in weaknesses_map[v]:
            if w not in seen:
                seen.add(w)
                all_weaknesses.append(w)

    insights = InsightData(
        overall_score=overall_score,
        best_platform=input.platform,
        psychology_triggers=[
            PsychologyTrigger(
                name=psych_context.primary_trigger,
                description=f"Urgency level: {psych_context.urgency_level:.0%}",
            )
        ],
        marketing_reasoning=(
            f"Campaign optimized for {input.audience} audience on "
            f"{input.platform} with {input.tone} tone."
        ),
        ab_results=[
            ABResult(variant_id=b.variant_id, prediction=b.ab_prediction)
            for b in banners
        ],
        weaknesses=all_weaknesses,
        brain_data=psych_context.brain_data,
    )

    # -----------------------------------------------------------------------
    # Step 7 — Persist to DB (with one retry on failure)
    # -----------------------------------------------------------------------
    campaign_id: int | None = None
    timeline_json = [entry.model_dump(mode="json") for entry in timeline_entries]

    async def _insert() -> int:
        row = CampaignHistory(
            user_id=user_id,
            campaign_name=input.campaign_name,
            platform=input.platform,
            tone=input.tone,
            audience=input.audience,
            emotion=input.emotion,
            banners=[b.model_dump(mode="json") for b in banners],
            images=image_urls,
            score=overall_score,
            timeline=timeline_json,
        )
        db.add(row)
        await db.commit()
        await db.refresh(row)
        return row.id

    try:
        campaign_id = await _insert()
    except Exception as first_err:
        logger.warning("DB insert failed (attempt 1): %s — retrying…", first_err)
        try:
            await db.rollback()
            campaign_id = await _insert()
        except Exception as second_err:
            logger.error("DB insert failed (attempt 2): %s — campaign_id set to None", second_err)
            campaign_id = None

    # -----------------------------------------------------------------------
    # Step 8 — Sanity check
    # -----------------------------------------------------------------------
    assert len(banners) == 3, f"Expected 3 banners, got {len(banners)}"

    # -----------------------------------------------------------------------
    # Step 9 — Return result
    # -----------------------------------------------------------------------
    return GenerationResult(
        banners=banners,
        insights=insights,
        campaign_id=campaign_id,
        timeline=timeline_entries,
    )

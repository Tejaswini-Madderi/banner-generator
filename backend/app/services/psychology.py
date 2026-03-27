from dataclasses import dataclass, field
from typing import Optional
from app.models.schemas import (
    AIBrainData,
    BrainNode,
    BrainEdge,
    ScoreBreakdown,
    CampaignInput,
)


# ---------------------------------------------------------------------------
# Internal dataclass (not exposed via schemas.py)
# ---------------------------------------------------------------------------

@dataclass
class PsychologyContext:
    primary_trigger: str
    urgency_level: float          # [0.0, 1.0]
    color_psychology: list[str]   # non-empty list of hex strings
    brain_data: AIBrainData


# ---------------------------------------------------------------------------
# Simple TextVariant dataclass used by scoring / weakness detection
# ---------------------------------------------------------------------------

@dataclass
class TextVariant:
    headline: str
    subtext: str
    cta_text: str


# ---------------------------------------------------------------------------
# Lookup tables
# ---------------------------------------------------------------------------

_TRIGGER_MAP: dict[tuple[str, str, str], str] = {
    # (tone, audience, emotion) -> primary_trigger
    ("professional", "business",  "urgent"):   "Authority & Urgency",
    ("professional", "business",  "luxury"):   "Prestige & Trust",
    ("professional", "business",  "friendly"): "Partnership & Growth",
    ("professional", "youth",     "urgent"):   "Opportunity & Speed",
    ("professional", "youth",     "luxury"):   "Aspiration & Status",
    ("professional", "youth",     "friendly"): "Mentorship & Progress",
    ("professional", "general",   "urgent"):   "Clarity & Action",
    ("professional", "general",   "luxury"):   "Quality & Reliability",
    ("professional", "general",   "friendly"): "Helpfulness & Value",
    ("casual",       "business",  "urgent"):   "Efficiency & Results",
    ("casual",       "business",  "luxury"):   "Comfort & Excellence",
    ("casual",       "business",  "friendly"): "Community & Collaboration",
    ("casual",       "youth",     "urgent"):   "FOMO & Excitement",
    ("casual",       "youth",     "luxury"):   "Lifestyle & Desire",
    ("casual",       "youth",     "friendly"): "Fun & Belonging",
    ("casual",       "general",   "urgent"):   "Simplicity & Speed",
    ("casual",       "general",   "luxury"):   "Everyday Indulgence",
    ("casual",       "general",   "friendly"): "Warmth & Accessibility",
    ("exciting",     "business",  "urgent"):   "Competitive Edge",
    ("exciting",     "business",  "luxury"):   "Innovation & Prestige",
    ("exciting",     "business",  "friendly"): "Energy & Partnership",
    ("exciting",     "youth",     "urgent"):   "Hype & Immediacy",
    ("exciting",     "youth",     "luxury"):   "Exclusivity & Cool",
    ("exciting",     "youth",     "friendly"): "Viral & Social Proof",
    ("exciting",     "general",   "urgent"):   "Bold Action",
    ("exciting",     "general",   "luxury"):   "Wow Factor",
    ("exciting",     "general",   "friendly"): "Joy & Discovery",
}

_URGENCY_MAP: dict[tuple[str, str, str], float] = {
    ("professional", "business",  "urgent"):   0.85,
    ("professional", "business",  "luxury"):   0.30,
    ("professional", "business",  "friendly"): 0.40,
    ("professional", "youth",     "urgent"):   0.80,
    ("professional", "youth",     "luxury"):   0.35,
    ("professional", "youth",     "friendly"): 0.45,
    ("professional", "general",   "urgent"):   0.75,
    ("professional", "general",   "luxury"):   0.25,
    ("professional", "general",   "friendly"): 0.40,
    ("casual",       "business",  "urgent"):   0.70,
    ("casual",       "business",  "luxury"):   0.30,
    ("casual",       "business",  "friendly"): 0.50,
    ("casual",       "youth",     "urgent"):   0.90,
    ("casual",       "youth",     "luxury"):   0.40,
    ("casual",       "youth",     "friendly"): 0.55,
    ("casual",       "general",   "urgent"):   0.65,
    ("casual",       "general",   "luxury"):   0.30,
    ("casual",       "general",   "friendly"): 0.50,
    ("exciting",     "business",  "urgent"):   0.95,
    ("exciting",     "business",  "luxury"):   0.50,
    ("exciting",     "business",  "friendly"): 0.60,
    ("exciting",     "youth",     "urgent"):   1.00,
    ("exciting",     "youth",     "luxury"):   0.55,
    ("exciting",     "youth",     "friendly"): 0.65,
    ("exciting",     "general",   "urgent"):   0.90,
    ("exciting",     "general",   "luxury"):   0.45,
    ("exciting",     "general",   "friendly"): 0.60,
}

_COLOR_MAP: dict[tuple[str, str, str], list[str]] = {
    ("professional", "business",  "urgent"):   ["#C0392B", "#2C3E50", "#ECF0F1"],
    ("professional", "business",  "luxury"):   ["#2C3E50", "#BDC3C7", "#F39C12"],
    ("professional", "business",  "friendly"): ["#2980B9", "#ECF0F1", "#27AE60"],
    ("professional", "youth",     "urgent"):   ["#E74C3C", "#2C3E50", "#F1C40F"],
    ("professional", "youth",     "luxury"):   ["#8E44AD", "#2C3E50", "#F39C12"],
    ("professional", "youth",     "friendly"): ["#3498DB", "#ECF0F1", "#2ECC71"],
    ("professional", "general",   "urgent"):   ["#C0392B", "#34495E", "#ECF0F1"],
    ("professional", "general",   "luxury"):   ["#2C3E50", "#D4AC0D", "#ECF0F1"],
    ("professional", "general",   "friendly"): ["#2980B9", "#ECF0F1", "#1ABC9C"],
    ("casual",       "business",  "urgent"):   ["#E67E22", "#2C3E50", "#ECF0F1"],
    ("casual",       "business",  "luxury"):   ["#6C3483", "#ECF0F1", "#F0B27A"],
    ("casual",       "business",  "friendly"): ["#1ABC9C", "#ECF0F1", "#3498DB"],
    ("casual",       "youth",     "urgent"):   ["#FF5733", "#1C2833", "#FFC300"],
    ("casual",       "youth",     "luxury"):   ["#9B59B6", "#1C2833", "#F8C471"],
    ("casual",       "youth",     "friendly"): ["#F39C12", "#ECF0F1", "#E74C3C"],
    ("casual",       "general",   "urgent"):   ["#E74C3C", "#ECF0F1", "#F39C12"],
    ("casual",       "general",   "luxury"):   ["#7D3C98", "#ECF0F1", "#F0E6FF"],
    ("casual",       "general",   "friendly"): ["#27AE60", "#ECF0F1", "#F39C12"],
    ("exciting",     "business",  "urgent"):   ["#C0392B", "#1A252F", "#F39C12"],
    ("exciting",     "business",  "luxury"):   ["#1A252F", "#D4AC0D", "#C0392B"],
    ("exciting",     "business",  "friendly"): ["#2471A3", "#ECF0F1", "#E74C3C"],
    ("exciting",     "youth",     "urgent"):   ["#FF0000", "#000000", "#FFD700"],
    ("exciting",     "youth",     "luxury"):   ["#6C3483", "#000000", "#FFD700"],
    ("exciting",     "youth",     "friendly"): ["#FF6B6B", "#1C2833", "#48C9B0"],
    ("exciting",     "general",   "urgent"):   ["#E74C3C", "#1C2833", "#F1C40F"],
    ("exciting",     "general",   "luxury"):   ["#1A252F", "#C0392B", "#F39C12"],
    ("exciting",     "general",   "friendly"): ["#E74C3C", "#ECF0F1", "#27AE60"],
}


# ---------------------------------------------------------------------------
# Task 5.1 — build_psychology_context
# ---------------------------------------------------------------------------

def build_psychology_context(
    tone: str,
    audience: str,
    emotion: str,
) -> PsychologyContext:
    """Build a PsychologyContext from tone/audience/emotion inputs."""
    key = (tone, audience, emotion)

    primary_trigger = _TRIGGER_MAP.get(key, "Engagement & Awareness")
    urgency_level = _URGENCY_MAP.get(key, 0.5)
    color_psychology = _COLOR_MAP.get(key, ["#2C3E50", "#ECF0F1", "#3498DB"])

    # --- Build AIBrainData ---
    # Node weights derived from inputs
    _tone_weight = {"professional": 0.7, "casual": 0.55, "exciting": 0.9}.get(tone, 0.6)
    _aud_weight  = {"youth": 0.8, "business": 0.65, "general": 0.5}.get(audience, 0.6)
    _emo_weight  = {"urgent": 0.95, "luxury": 0.6, "friendly": 0.55}.get(emotion, 0.6)

    nodes = [
        BrainNode(id="emotion",   label="Emotion",   weight=_emo_weight),
        BrainNode(id="audience",  label="Audience",  weight=_aud_weight),
        BrainNode(id="tone",      label="Tone",      weight=_tone_weight),
        BrainNode(id="cta",       label="CTA",       weight=round((_emo_weight + _tone_weight) / 2, 3)),
        BrainNode(id="visual",    label="Visual",    weight=round((_aud_weight + _emo_weight) / 2, 3)),
        BrainNode(id="platform",  label="Platform",  weight=round((_tone_weight + _aud_weight) / 2, 3)),
    ]

    edges = [
        BrainEdge(source="emotion",  target="cta",      strength=round(_emo_weight * 0.9, 3)),
        BrainEdge(source="audience", target="visual",   strength=round(_aud_weight * 0.85, 3)),
        BrainEdge(source="tone",     target="cta",      strength=round(_tone_weight * 0.8, 3)),
        BrainEdge(source="tone",     target="platform", strength=round(_tone_weight * 0.75, 3)),
        BrainEdge(source="emotion",  target="visual",   strength=round(_emo_weight * 0.7, 3)),
        BrainEdge(source="audience", target="platform", strength=round(_aud_weight * 0.65, 3)),
    ]

    activated_modules = [n.id for n in nodes if n.weight > 0.5]

    brain_data = AIBrainData(
        nodes=nodes,
        edges=edges,
        activated_modules=activated_modules,
    )

    return PsychologyContext(
        primary_trigger=primary_trigger,
        urgency_level=urgency_level,
        color_psychology=color_psychology,
        brain_data=brain_data,
    )


# ---------------------------------------------------------------------------
# Task 5.2 — score_banner
# ---------------------------------------------------------------------------

_ACTION_WORDS = {"get", "buy", "try", "start", "join", "discover"}

_EMOTION_KEYWORDS: dict[str, list[str]] = {
    "urgent":   ["now", "today", "limited", "hurry", "fast", "instant", "immediately", "urgent"],
    "luxury":   ["premium", "exclusive", "elite", "luxury", "prestige", "finest", "ultimate"],
    "friendly": ["welcome", "together", "easy", "simple", "love", "happy", "enjoy", "free"],
}

_AUDIENCE_KEYWORDS: dict[str, list[str]] = {
    "youth":    ["cool", "trend", "vibe", "fresh", "new", "young", "gen", "style"],
    "business": ["roi", "growth", "results", "efficiency", "professional", "enterprise", "scale"],
    "general":  ["everyone", "all", "simple", "easy", "best", "great", "value"],
}

_PLATFORM_TONE_FIT: dict[tuple[str, str], int] = {
    ("instagram", "exciting"):    25,
    ("instagram", "casual"):      20,
    ("instagram", "professional"): 12,
    ("linkedin",  "professional"): 25,
    ("linkedin",  "casual"):       18,
    ("linkedin",  "exciting"):     10,
    ("twitter",   "casual"):       22,
    ("twitter",   "exciting"):     20,
    ("twitter",   "professional"): 15,
}


def score_banner(
    text_variant: TextVariant,
    image_url: str,
    input: CampaignInput,
    psych_context: PsychologyContext,
) -> tuple[int, ScoreBreakdown]:
    """Score a banner variant and return (total_score, ScoreBreakdown)."""

    # --- CTA strength (0–30) ---
    cta_words = text_variant.cta_text.lower().split()
    action_hit = any(w in _ACTION_WORDS for w in cta_words)
    cta_length_score = min(len(cta_words) * 4, 18)          # up to 18 for length
    cta_action_score = 12 if action_hit else 0               # 12 bonus for action word
    cta_strength = min(cta_length_score + cta_action_score, 30)

    # --- Emotional alignment (0–25) ---
    text_lower = (text_variant.headline + " " + text_variant.subtext + " " + text_variant.cta_text).lower()
    emotion_kws = _EMOTION_KEYWORDS.get(input.emotion, [])
    hits = sum(1 for kw in emotion_kws if kw in text_lower)
    emotional_alignment = min(hits * 6, 25)

    # --- Platform fit (0–25) ---
    platform_fit = _PLATFORM_TONE_FIT.get((input.platform, input.tone), 10)

    # --- Audience resonance (0–20) ---
    audience_kws = _AUDIENCE_KEYWORDS.get(input.audience, [])
    aud_hits = sum(1 for kw in audience_kws if kw in text_lower)
    audience_resonance = min(aud_hits * 5, 20)

    total = cta_strength + emotional_alignment + platform_fit + audience_resonance
    assert 0 <= total <= 100, f"Score out of range: {total}"

    breakdown = ScoreBreakdown(
        cta_strength=cta_strength,
        emotional_alignment=emotional_alignment,
        platform_fit=platform_fit,
        audience_resonance=audience_resonance,
        total=total,
    )
    return total, breakdown


# ---------------------------------------------------------------------------
# Task 5.4 — predict_ab_engagement
# ---------------------------------------------------------------------------

_PLATFORM_MODIFIER: dict[str, float] = {
    "instagram": 5.0,
    "linkedin":  2.0,
    "twitter":   3.0,
}


def predict_ab_engagement(score: int, platform: str) -> float:
    """Predict A/B engagement rate as a float in [50.0, 99.0]."""
    base = 50.0 + (score / 100.0) * 40.0
    modifier = _PLATFORM_MODIFIER.get(platform, 0.0)
    result = base + modifier
    return max(50.0, min(99.0, result))


# ---------------------------------------------------------------------------
# Task 5.6 — detect_weaknesses
# ---------------------------------------------------------------------------

def detect_weaknesses(text_variant: TextVariant, input: CampaignInput) -> list[str]:
    """Return a list of 0–3 weakness strings for the given banner variant."""
    weaknesses: list[str] = []

    # 1. CTA too short (< 3 words)
    if len(text_variant.cta_text.split()) < 3:
        weaknesses.append("CTA is too brief — add a stronger action phrase")

    # 2. Headline lacks campaign-specific keywords
    campaign_keywords = set(input.campaign_name.lower().split())
    headline_words = set(text_variant.headline.lower().split())
    if not campaign_keywords & headline_words:
        weaknesses.append("Headline lacks campaign-specific keywords")

    # 3. Subtext too short (< 20 chars)
    if len(text_variant.subtext) < 20:
        weaknesses.append("Subtext is too short to convey value")

    return weaknesses

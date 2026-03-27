import asyncio
import os
import re
import httpx
from app.models.schemas import CampaignInput
from app.services.psychology import PsychologyContext

_INJECTION_PATTERNS = [
    r"ignore previous", r"ignore all", r"disregard",
    r"forget instructions", r"system prompt", r"you are now",
    r"act as", r"<[^>]*>",
]

_VARIANT_STYLES: dict[str, str] = {
    "bold":    "vibrant neon colors, high energy, dynamic composition, bright lighting",
    "minimal": "clean white space, minimal elements, soft shadows, modern typography",
    "luxury":  "dark background, gold accents, elegant composition, premium feel",
}

_PLATFORM_SUFFIXES: dict[str, str] = {
    "instagram": "eye-catching Instagram ad composition, square format",
    "linkedin":  "professional LinkedIn banner, wide format",
    "twitter":   "bold Twitter header, horizontal format",
}

_QUALITY_SUFFIX = "cinematic lighting, depth of field, ultra realistic advertising style, 8k"
_STOP_WORDS = {"the", "a", "an", "and", "or", "for", "of", "in", "to", "with"}


def _sanitize_campaign_name(name: str) -> str:
    result = name
    for pattern in _INJECTION_PATTERNS:
        result = re.sub(pattern, "", result, flags=re.IGNORECASE)
    return result.strip()


def _extract_subject(sanitized_name: str) -> str:
    words = [w for w in sanitized_name.split() if w.lower() not in _STOP_WORDS and w.isalpha()]
    return " ".join(words[:3]) if words else sanitized_name[:30]


def build_image_prompt(input: CampaignInput, variant_id: str, psych_context: PsychologyContext) -> str:
    sanitized = _sanitize_campaign_name(input.campaign_name)
    style = _VARIANT_STYLES.get(variant_id, _VARIANT_STYLES["bold"])
    platform_suffix = _PLATFORM_SUFFIXES.get(input.platform, "")

    emotion_visuals = {
        "urgent": "with urgency, limited time offer feel, bold call-to-action elements",
        "luxury": "with premium luxury feel, elegant and sophisticated",
        "friendly": "with warm friendly atmosphere, welcoming and approachable",
    }
    tone_visuals = {
        "professional": "professional corporate style",
        "casual": "casual lifestyle feel",
        "exciting": "exciting energetic vibrant atmosphere",
    }
    audience_visuals = {
        "youth": "targeting young audience, trendy modern aesthetic",
        "business": "targeting business professionals, corporate setting",
        "general": "broad appeal, universal themes",
    }

    emotion_desc = emotion_visuals.get(input.emotion, "")
    tone_desc = tone_visuals.get(input.tone, "")
    audience_desc = audience_visuals.get(input.audience, "")

    # Include user's custom description if provided
    custom_desc = f" Description: {input.banner_description}." if input.banner_description else ""

    prompt = (
        f"Professional advertising banner image for '{sanitized}' campaign.{custom_desc} "
        f"The image must clearly represent and be themed around '{sanitized}'. "
        f"{tone_desc}, {audience_desc}, {emotion_desc}. "
        f"Visual style: {style}. "
        f"Format: {platform_suffix}. "
        f"{_QUALITY_SUFFIX}. "
        f"No text overlays in the image."
    )
    assert len(prompt) > 20
    return prompt


async def _generate_with_stability(prompt: str) -> str | None:
    api_key = os.environ.get("STABILITY_API_KEY", "")
    if not api_key:
        return None
    try:
        import base64
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                "https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                json={
                    "text_prompts": [
                        {"text": prompt, "weight": 1.0},
                        {"text": "blurry, low quality, text, watermark, logo", "weight": -1.0},
                    ],
                    "cfg_scale": 7,
                    "height": 1024,
                    "width": 1024,
                    "steps": 30,
                    "samples": 1,
                },
            )
            print(f"[STABILITY] Response status: {response.status_code}")
            if response.status_code != 200:
                print(f"[STABILITY] Error: {response.text[:200]}")
                return None
            data = response.json()
            img_b64 = data["artifacts"][0]["base64"]
            # Save to a temp file and serve it, or return as data URL
            img_bytes = base64.b64decode(img_b64)
            # Save to backend/static/ directory
            import hashlib
            filename = hashlib.md5(prompt.encode()).hexdigest()[:16] + ".png"
            static_dir = os.path.join(os.path.dirname(__file__), "..", "..", "static")
            os.makedirs(static_dir, exist_ok=True)
            filepath = os.path.join(static_dir, filename)
            with open(filepath, "wb") as f:
                f.write(img_bytes)
            print(f"[STABILITY] Image saved: {filename}")
            return f"http://localhost:8000/static/{filename}"
    except Exception as e:
        print(f"[STABILITY] Exception: {e}")
    return None
    api_key = os.environ.get("OPENAI_API_KEY", "")
    print(f"[IMAGE] API key present: {bool(api_key)}, key starts with: {api_key[:10] if api_key else 'NONE'}")
    if not api_key:
        print("[IMAGE] ERROR: OPENAI_API_KEY not set")
        return None
    try:
        print(f"[IMAGE] Calling OpenAI with prompt: {prompt[:80]}...")
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                "https://api.openai.com/v1/images/generations",
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={"model": "dall-e-3", "prompt": prompt, "n": 1, "size": "1024x1024", "quality": "standard"},
            )
            print(f"[IMAGE] OpenAI response status: {response.status_code}")
            if response.status_code != 200:
                print(f"[IMAGE] OpenAI error: {response.text[:200]}")
                return None
            data = response.json()
            url = data["data"][0]["url"]
            print(f"[IMAGE] SUCCESS: {url[:60]}")
            return url if url.startswith("http") else None
    except Exception as e:
        print(f"[IMAGE] EXCEPTION: {e}")
    return None


async def _generate_single_image(prompt: str, index: int) -> str:
    # Try Gemini Flask microservice first
    gemini_url = os.environ.get("GEMINI_IMAGE_SERVER", "http://localhost:5001")
    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            resp = await client.post(
                f"{gemini_url}/generate-image",
                json={"prompt": prompt},
            )
            if resp.status_code == 200:
                url = resp.json().get("url", "")
                if url.startswith("http"):
                    print(f"[IMAGE] Gemini success: {url[:60]}")
                    return url
            else:
                print(f"[IMAGE] Gemini server error: {resp.status_code}")
    except Exception as e:
        print(f"[IMAGE] Gemini server unreachable: {e}")

    # Try Stability AI second
    url = await _generate_with_stability(prompt)
    if url:
        return url

    # Final fallback: Pexels themed images
    import re as _re
    match = _re.search(r"for '([^']+)' campaign", prompt)
    topic = match.group(1) if match else "advertising"
    desc_match = _re.search(r"Description: (.+?)(?:\.|$)", prompt)
    if desc_match:
        topic = f"{topic} {desc_match.group(1)}"

    pexels_key = os.environ.get("PEXELS_API_KEY", "")
    if pexels_key:
        try:
            query = topic.replace(" ", "+")[:80]
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    f"https://api.pexels.com/v1/search?query={query}&per_page=9&orientation=square",
                    headers={"Authorization": pexels_key},
                )
                if resp.status_code == 200:
                    photos = resp.json().get("photos", [])
                    if photos:
                        photo = photos[index % len(photos)]
                        return photo["src"]["large2x"]
        except Exception as e:
            print(f"[IMAGE] Pexels error: {e}")

    seed = abs(hash(prompt + str(index))) % 10000
    return f"https://picsum.photos/seed/{seed}/1024/1024"


async def parallel_generate_images(prompts: list[str]) -> list[str]:
    results = await asyncio.gather(
        *[_generate_single_image(prompt, i) for i, prompt in enumerate(prompts)]
    )
    urls = list(results)
    assert len(urls) == 3
    for url in urls:
        assert url.startswith("http")
    return urls

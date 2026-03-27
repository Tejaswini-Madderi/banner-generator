import random
from app.services.psychology import TextVariant, PsychologyContext

_STOP_WORDS = {"the", "a", "an", "and", "or", "for", "of", "in", "to", "with"}

_HEADLINE_TEMPLATES: dict[str, list[str]] = {
    "bold":    ["{keyword} That Changes Everything", "Unleash {keyword} Power", "The {keyword} Revolution"],
    "minimal": ["Pure {keyword}", "Simply {keyword}", "{keyword}, Refined"],
    "luxury":  ["The Art of {keyword}", "Exquisite {keyword}", "Elevate with {keyword}"],
}

_SUBTEXT_TEMPLATES: dict[str, str] = {
    "bold":    "Experience the most powerful {keyword} solution. Built for those who demand results.",
    "minimal": "Clean. Simple. Effective. {keyword} designed for modern life.",
    "luxury":  "Crafted for the discerning few. {keyword} at its finest.",
}

_CTA_TEMPLATES: dict[str, list[str]] = {
    "bold_high_urgency": ["Get It Now"],
    "bold_low_urgency":  ["Discover More"],
    "minimal":           ["Learn More", "Explore Now"],
    "luxury":            ["Request Access", "Experience It"],
}


def _extract_keywords(campaign_name: str) -> list[str]:
    words = campaign_name.lower().split()
    return [w for w in words if w not in _STOP_WORDS and w.isalpha()]


def generate_text(
    campaign_name: str,
    style_rules: dict,
    psych_context: PsychologyContext,
) -> TextVariant:
    keywords = _extract_keywords(campaign_name)
    keyword = keywords[0].capitalize() if keywords else campaign_name.split()[0].capitalize()

    variant_id: str = style_rules.get("variant_id", "bold")
    headline_style: str = style_rules.get("headline_style", "bold")
    cta_style: str = style_rules.get("cta_style", "bold")
    subtext_style: str = style_rules.get("subtext_style", "bold")

    # Headline
    templates = _HEADLINE_TEMPLATES.get(headline_style, _HEADLINE_TEMPLATES["bold"])
    raw_headline = templates[hash(variant_id) % len(templates)].format(keyword=keyword)
    headline = raw_headline[:60]

    # Subtext
    raw_subtext = _SUBTEXT_TEMPLATES.get(subtext_style, _SUBTEXT_TEMPLATES["bold"]).format(keyword=keyword)
    subtext = raw_subtext[:120]

    # CTA
    if cta_style == "bold":
        if psych_context.urgency_level > 0.7:
            cta_options = _CTA_TEMPLATES["bold_high_urgency"]
        else:
            cta_options = _CTA_TEMPLATES["bold_low_urgency"]
    elif cta_style == "minimal":
        cta_options = _CTA_TEMPLATES["minimal"]
    else:
        cta_options = _CTA_TEMPLATES["luxury"]

    raw_cta = cta_options[hash(variant_id) % len(cta_options)]
    cta_text = raw_cta[:25]

    assert len(headline) <= 60, f"Headline too long: {len(headline)}"
    assert len(subtext) <= 120, f"Subtext too long: {len(subtext)}"
    assert len(cta_text) <= 25, f"CTA too long: {len(cta_text)}"

    return TextVariant(headline=headline, subtext=subtext, cta_text=cta_text)

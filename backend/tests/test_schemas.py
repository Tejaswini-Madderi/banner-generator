"""Basic smoke tests for Pydantic schema validation."""
import pytest
from pydantic import ValidationError
from app.models.schemas import CampaignInput, BannerVariant, ScoreBreakdown, InsightData


def test_campaign_input_valid():
    data = CampaignInput(
        campaign_name="Summer Sale",
        platform="instagram",
        tone="exciting",
        audience="youth",
        emotion="urgent",
    )
    assert data.campaign_name == "Summer Sale"
    assert data.platform == "instagram"


def test_campaign_input_rejects_invalid_platform():
    with pytest.raises(ValidationError):
        CampaignInput(
            campaign_name="Test",
            platform="tiktok",  # invalid
            tone="casual",
            audience="general",
            emotion="friendly",
        )


def test_campaign_input_rejects_empty_name():
    with pytest.raises(ValidationError):
        CampaignInput(
            campaign_name="",
            platform="linkedin",
            tone="professional",
            audience="business",
            emotion="luxury",
        )


def test_score_breakdown_valid():
    breakdown = ScoreBreakdown(
        cta_strength=25,
        emotional_alignment=20,
        platform_fit=20,
        audience_resonance=15,
        total=80,
    )
    assert breakdown.total == 80


def test_score_breakdown_rejects_out_of_range():
    with pytest.raises(ValidationError):
        ScoreBreakdown(
            cta_strength=35,  # exceeds max 30
            emotional_alignment=20,
            platform_fit=20,
            audience_resonance=15,
            total=90,
        )


def test_banner_variant_ab_prediction_range():
    with pytest.raises(ValidationError):
        BannerVariant(
            variant_id="bold",
            headline="Test Headline",
            subtext="Test subtext for the banner",
            cta_text="Buy Now",
            image_url="http://example.com/img.jpg",
            image_prompt="test prompt",
            gradient_style="linear-gradient(135deg, #000, #fff)",
            score=80,
            ab_prediction=45.0,  # below minimum 50.0
            weaknesses=[],
        )

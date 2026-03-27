from pydantic import BaseModel, Field
from typing import Literal, Optional
from datetime import datetime


class CampaignInput(BaseModel):
    campaign_name: str = Field(..., min_length=1, max_length=100, alias="campaignName")
    platform: Literal["instagram", "linkedin", "twitter"]
    tone: Literal["professional", "casual", "exciting"]
    audience: Literal["youth", "business", "general"]
    emotion: Literal["urgent", "luxury", "friendly"]
    banner_description: Optional[str] = Field(None, max_length=300, alias="bannerDescription")

    model_config = {"populate_by_name": True}


class ScoreBreakdown(BaseModel):
    cta_strength: int = Field(..., ge=0, le=30)
    emotional_alignment: int = Field(..., ge=0, le=25)
    platform_fit: int = Field(..., ge=0, le=25)
    audience_resonance: int = Field(..., ge=0, le=20)
    total: int = Field(..., ge=0, le=100)


class BannerVariant(BaseModel):
    variant_id: str
    headline: str
    subtext: str
    cta_text: str
    image_url: str
    image_prompt: str
    gradient_style: str
    score: int = Field(..., ge=0, le=100)
    ab_prediction: float = Field(..., ge=50.0, le=99.0)
    weaknesses: list[str]
    score_breakdown: Optional[ScoreBreakdown] = None
    image_source: str = "generated"


class PsychologyTrigger(BaseModel):
    name: str
    description: str


class ABResult(BaseModel):
    variant_id: str
    prediction: float


class BrainNode(BaseModel):
    id: str
    label: str
    weight: float = Field(..., ge=0.0, le=1.0)


class BrainEdge(BaseModel):
    source: str
    target: str
    strength: float = Field(..., ge=0.0, le=1.0)


class AIBrainData(BaseModel):
    nodes: list[BrainNode]
    edges: list[BrainEdge]
    activated_modules: list[str]


class TimelineEntry(BaseModel):
    step_id: str
    label: str
    started_at: datetime
    duration_ms: int = Field(..., ge=0)


class InsightData(BaseModel):
    overall_score: int = Field(..., ge=0, le=100)
    best_platform: str
    psychology_triggers: list[PsychologyTrigger]
    marketing_reasoning: str
    ab_results: list[ABResult]
    weaknesses: list[str]
    brain_data: Optional[AIBrainData] = None


class GenerationResult(BaseModel):
    banners: list[BannerVariant]
    insights: InsightData
    campaign_id: Optional[int] = None
    timeline: Optional[list[TimelineEntry]] = None

export interface CampaignInput {
  campaignName: string
  platform: 'instagram' | 'linkedin' | 'twitter'
  tone: 'professional' | 'casual' | 'exciting'
  audience: 'youth' | 'business' | 'general'
  emotion: 'urgent' | 'luxury' | 'friendly'
  bannerDescription?: string
}

export interface ScoreBreakdown {
  ctaStrength: number
  emotionalAlignment: number
  platformFit: number
  audienceResonance: number
  total: number
}

export interface BannerVariant {
  id: 'bold' | 'minimal' | 'luxury'
  label: string
  headline: string
  subtext: string
  ctaText: string
  imageUrl: string
  gradientStyle: string
  score: number
  abPrediction: number
  weaknesses: string[]
  scoreBreakdown?: ScoreBreakdown
}

export interface PsychologyTrigger {
  name: string
  description: string
}

export interface ABResult {
  variantId: string
  prediction: number
}

export interface BrainNode {
  id: string
  label: string
  weight: number
}

export interface BrainEdge {
  source: string
  target: string
  strength: number
}

export interface AIBrainData {
  nodes: BrainNode[]
  edges: BrainEdge[]
  activatedModules: string[]
}

export interface TimelineEntry {
  stepId: string
  label: string
  startedAt: string
  durationMs: number
}

export interface InsightData {
  overallScore: number
  bestPlatform: string
  psychologyTriggers: PsychologyTrigger[]
  marketingReasoning: string
  abResults: ABResult[]
  weaknesses: string[]
  brainData?: AIBrainData
}

export interface GenerationResult {
  banners: BannerVariant[]
  insights: InsightData
  campaignId: number | null
  timeline?: TimelineEntry[]
}

export interface HistoryItem {
  id: number
  campaignName: string
  platform: string
  score: number
  createdAt: string
  thumbnailUrl: string
}

export interface AuthUser {
  id: number
  email: string
  accessToken: string
}

export interface AppState {
  user: AuthUser | null
  currentCampaign: CampaignInput | null
  generationResult: GenerationResult | null
  isGenerating: boolean
  thinkingStep: number
  history: HistoryItem[]
  selectedBanner: string | null
  previewBanner: BannerVariant | null
  thinkingTimeline: TimelineEntry[]
}

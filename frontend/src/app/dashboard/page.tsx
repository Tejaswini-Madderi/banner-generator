'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import axios from 'axios'
import Cookies from 'js-cookie'

import InputPanel from '@/components/InputPanel'
import BannerCard from '@/components/BannerCard'
import InsightsPanel from '@/components/InsightsPanel'
import AIThinkingOverlay from '@/components/AIThinkingOverlay'
import BannerPreviewModal from '@/components/BannerPreviewModal'
import ThinkingTimeline from '@/components/ThinkingTimeline'

import {
  AuthUser,
  CampaignInput,
  GenerationResult,
  BannerVariant,
  TimelineEntry,
  HistoryItem,
  ScoreBreakdown,
} from '@/types'

function mapScoreBreakdown(raw: Record<string, number> | undefined): ScoreBreakdown | undefined {
  if (!raw) return undefined
  return {
    ctaStrength: raw.cta_strength ?? 0,
    emotionalAlignment: raw.emotional_alignment ?? 0,
    platformFit: raw.platform_fit ?? 0,
    audienceResonance: raw.audience_resonance ?? 0,
    total: raw.total ?? 0,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapBannerVariant(raw: any): BannerVariant {
  return {
    id: raw.variant_id ?? raw.id,
    label: raw.label ?? raw.variant_id ?? raw.id,
    headline: raw.headline,
    subtext: raw.subtext,
    ctaText: raw.cta_text ?? raw.ctaText,
    imageUrl: raw.image_url ?? raw.imageUrl ?? '',
    gradientStyle: raw.gradient_style ?? raw.gradientStyle ?? '',
    score: raw.score ?? 0,
    abPrediction: raw.ab_prediction ?? raw.abPrediction ?? 0,
    weaknesses: raw.weaknesses ?? [],
    scoreBreakdown: mapScoreBreakdown(raw.score_breakdown ?? raw.scoreBreakdown),
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapGenerationResult(raw: any): GenerationResult {
  const banners: BannerVariant[] = (raw.banners ?? []).map(mapBannerVariant)
  const rawInsights = raw.insights ?? {}
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const psychologyTriggers = (rawInsights.psychology_triggers ?? rawInsights.psychologyTriggers ?? []).map((t: any) => ({ name: t.name, description: t.description }))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const abResults = (rawInsights.ab_results ?? rawInsights.abResults ?? []).map((r: any) => ({ variantId: r.variant_id ?? r.variantId, prediction: r.prediction }))
  const brainRaw = rawInsights.brain_data ?? rawInsights.brainData
  const brainData = brainRaw ? { nodes: brainRaw.nodes ?? [], edges: brainRaw.edges ?? [], activatedModules: brainRaw.activated_modules ?? brainRaw.activatedModules ?? [] } : undefined
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const timeline: TimelineEntry[] = (raw.timeline ?? []).map((e: any) => ({ stepId: e.step_id ?? e.stepId, label: e.label, startedAt: e.started_at ?? e.startedAt, durationMs: e.duration_ms ?? e.durationMs }))
  return {
    banners,
    insights: { overallScore: rawInsights.overall_score ?? rawInsights.overallScore ?? 0, bestPlatform: rawInsights.best_platform ?? rawInsights.bestPlatform ?? '', psychologyTriggers, marketingReasoning: rawInsights.marketing_reasoning ?? rawInsights.marketingReasoning ?? '', abResults, weaknesses: rawInsights.weaknesses ?? [], brainData },
    campaignId: raw.campaign_id ?? raw.campaignId ?? null,
    timeline,
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapHistoryItem(raw: any): HistoryItem {
  return { id: raw.id, campaignName: raw.campaign_name ?? raw.campaignName ?? '', platform: raw.platform ?? '', score: raw.score ?? 0, createdAt: raw.created_at ?? raw.createdAt ?? '', thumbnailUrl: raw.thumbnail_url ?? raw.thumbnailUrl ?? '' }
}

function getUserFromCookie(): AuthUser | null {
  try {
    const token = Cookies.get('access_token')
    if (!token) return null
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return { id: payload.sub ?? payload.id ?? 0, email: payload.email ?? '', accessToken: token }
  } catch { return null }
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<AuthUser | null>(null)
  const [currentCampaign, setCurrentCampaign] = useState<CampaignInput | null>(null)
  const [generationResult, setGenerationResult] = useState<GenerationResult | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [selectedBanner, setSelectedBanner] = useState<string | null>(null)
  const [previewBanner, setPreviewBanner] = useState<BannerVariant | null>(null)
  const [thinkingTimeline, setThinkingTimeline] = useState<TimelineEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(true)

  // suppress unused warning
  void currentCampaign

  useEffect(() => {
    const u = getUserFromCookie()
    if (!u) { router.replace('/login'); return }
    setUser(u)
  }, [router])

  useEffect(() => {
    const token = Cookies.get('access_token')
    if (!token) return
    setHistoryLoading(true)
    axios.get('http://localhost:8000/history', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setHistory((res.data ?? []).map(mapHistoryItem)))
      .catch((err) => { if (err.response?.status === 401) { Cookies.remove('access_token'); router.replace('/login') } })
      .finally(() => setHistoryLoading(false))
  }, [router])

  const handleGenerate = useCallback(async (input: CampaignInput) => {
    const token = Cookies.get('access_token')
    if (!token) { router.replace('/login'); return }
    setIsGenerating(true)
    setCurrentCampaign(input)
    try {
      const res = await axios.post('http://localhost:8000/generate', input, { headers: { Authorization: `Bearer ${token}` } })
      const result = mapGenerationResult(res.data)
      setGenerationResult(result)
      setThinkingTimeline(result.timeline ?? [])
      if (result.campaignId) {
        const newItem: HistoryItem = { id: result.campaignId, campaignName: input.campaignName, platform: input.platform, score: result.insights.overallScore, createdAt: new Date().toISOString(), thumbnailUrl: result.banners[0]?.imageUrl ?? '' }
        setHistory((prev) => [newItem, ...prev])
      }
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) { Cookies.remove('access_token'); router.replace('/login') }
      setIsGenerating(false)
    }
  }, [router])

  const handleThinkingComplete = useCallback(() => setIsGenerating(false), [])
  const handleHistorySelect = useCallback((_id: number) => { setSelectedBanner(null) }, [])
  const handleLogout = useCallback(() => { Cookies.remove('access_token'); router.replace('/login') }, [router])

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      <BannerPreviewModal banner={previewBanner} onClose={() => setPreviewBanner(null)} />
      <nav className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0f]/80 backdrop-blur-xl">
        <div className="max-w-screen-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="text-lg font-bold bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">AI Banner Intelligence</span>
          <div className="flex items-center gap-4">
            {user && <span className="text-sm text-gray-400 hidden sm:block">{user.email}</span>}
            <button onClick={handleLogout} className="text-sm px-4 py-1.5 rounded-lg border border-white/10 hover:border-purple-500/50 hover:bg-white/5 transition text-gray-300">Logout</button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-screen-2xl mx-auto w-full px-4 py-6 grid gap-6 lg:grid-cols-[320px_1fr_320px]">
        <aside><InputPanel onGenerate={handleGenerate} isGenerating={isGenerating} /></aside>

        <section className="flex flex-col gap-4">
          {generationResult === null ? (
            <div className="flex-1 flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl min-h-[320px]">
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                </div>
                <p className="text-white font-medium">Your banners will appear here</p>
                <p className="text-gray-500 text-sm mt-1">Fill in the campaign details and click Generate</p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              {generationResult.banners.map((banner) => (
                <BannerCard
                  key={banner.id}
                  banner={banner}
                  isSelected={selectedBanner === banner.id}
                  onSelect={(id) => {
                    setSelectedBanner(id)
                    const found = generationResult.banners.find((b) => b.id === id) ?? null
                    setPreviewBanner(found)
                  }}
                />
              ))}
            </div>
          )}
          <AIThinkingOverlay isActive={isGenerating} onComplete={handleThinkingComplete} />
          {!isGenerating && thinkingTimeline.length > 0 && (
            <ThinkingTimeline entries={thinkingTimeline} />
          )}
        </section>

        <aside>
          {historyLoading ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 space-y-4 animate-pulse">
              <div className="h-5 w-32 rounded bg-white/10" />
              <div className="h-24 rounded-xl bg-white/10" />
              <div className="h-16 rounded-xl bg-white/10" />
            </div>
          ) : (
            <InsightsPanel insights={generationResult?.insights ?? null} history={history} onHistorySelect={handleHistorySelect} />
          )}
        </aside>
      </main>
    </div>
  )
}

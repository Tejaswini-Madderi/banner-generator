'use client'

import { InsightData, HistoryItem } from '@/types'
import AIBrainLayer from './AIBrainLayer'
import ScoreBreakdownPanel from './ScoreBreakdownPanel'

interface InsightsPanelProps {
  insights: InsightData | null
  history: HistoryItem[]
  onHistorySelect: (id: number) => void
}

function CircularProgress({ value }: { value: number }) {
  const radius = 28
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (value / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="72" height="72" className="-rotate-90">
        <circle
          cx="36" cy="36" r={radius}
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="6"
          fill="none"
        />
        <circle
          cx="36" cy="36" r={radius}
          stroke="url(#scoreGrad)"
          strokeWidth="6"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.6s ease' }}
        />
        <defs>
          <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9333ea" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
      </svg>
      <span className="absolute text-white text-lg font-bold">{value}</span>
    </div>
  )
}

export default function InsightsPanel({ insights, history, onHistorySelect }: InsightsPanelProps) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 shadow-2xl space-y-6">
      <h2 className="text-lg font-semibold text-white">AI Insights</h2>

      {/* Main insights or placeholder */}
      {insights === null ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
              />
            </svg>
          </div>
          <p className="text-white font-medium">Generate your first banner</p>
          <p className="text-gray-500 text-sm mt-1">Insights will appear here after generation</p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Overall score */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5 border border-white/10">
            <CircularProgress value={insights.overallScore} />
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Overall Score</p>
              <p className="text-2xl font-bold text-white">{insights.overallScore}<span className="text-sm text-gray-400">/100</span></p>
            </div>
          </div>

          {/* Best platform */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Best Platform</p>
            <p className="text-white font-semibold capitalize">{insights.bestPlatform}</p>
          </div>

          {/* Psychology triggers */}
          {insights.psychologyTriggers.length > 0 && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Psychology Triggers</p>
              <ul className="space-y-2">
                {insights.psychologyTriggers.map((trigger) => (
                  <li key={trigger.name} className="flex flex-col">
                    <span className="text-purple-400 text-sm font-semibold">{trigger.name}</span>
                    <span className="text-gray-400 text-xs mt-0.5">{trigger.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Marketing reasoning */}
          {insights.marketingReasoning && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Marketing Reasoning</p>
              <p className="text-gray-300 text-sm leading-relaxed">{insights.marketingReasoning}</p>
            </div>
          )}

          {/* A/B results */}
          {insights.abResults.length > 0 && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">A/B Predictions</p>
              <ul className="space-y-2">
                {insights.abResults.map((result) => (
                  <li key={result.variantId} className="flex items-center justify-between">
                    <span className="text-white text-sm capitalize">{result.variantId}</span>
                    <span className="text-cyan-400 text-sm font-semibold">{result.prediction.toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Weaknesses */}
          {insights.weaknesses.length > 0 && (
            <div className="p-4 rounded-xl bg-white/5 border border-white/10">
              <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Weaknesses</p>
              <div className="flex flex-wrap gap-2">
                {insights.weaknesses.map((w) => (
                  <span
                    key={w}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-xs"
                  >
                    <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                      />
                    </svg>
                    {w}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* AI Brain Layer */}
          <AIBrainLayer brainData={insights.brainData} />

          {/* Score Breakdown (placeholder — populated from selected banner in modal) */}
          <ScoreBreakdownPanel breakdown={null} />
        </div>
      )}

      {/* History section */}
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-3">History</h3>
        {history.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-4">No history yet</p>
        ) : (
          <ul className="space-y-2">
            {history.map((item) => (
              <li key={item.id}>
                <button
                  onClick={() => onHistorySelect(item.id)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/50 hover:bg-white/10 transition text-left"
                >
                  {/* Thumbnail */}
                  <img
                    src={item.thumbnailUrl}
                    alt={item.campaignName}
                    className="w-12 h-9 rounded-lg object-cover flex-shrink-0 bg-white/10"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-white text-sm font-medium truncate">{item.campaignName}</p>
                    <p className="text-gray-500 text-xs capitalize">{item.platform}</p>
                  </div>
                  <div className="flex flex-col items-end flex-shrink-0">
                    <span className="text-purple-400 text-sm font-bold">{item.score}</span>
                    <span className="text-gray-600 text-[10px]">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

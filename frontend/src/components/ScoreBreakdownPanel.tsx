'use client'

import { motion } from 'framer-motion'
import { ScoreBreakdown } from '@/types'

interface ScoreBreakdownPanelProps {
  breakdown: ScoreBreakdown | null | undefined
}

const BARS = [
  { key: 'ctaStrength' as const, label: 'CTA Strength', max: 30 },
  { key: 'emotionalAlignment' as const, label: 'Emotional Alignment', max: 25 },
  { key: 'platformFit' as const, label: 'Platform Fit', max: 25 },
  { key: 'audienceResonance' as const, label: 'Audience Resonance', max: 20 },
]

export default function ScoreBreakdownPanel({ breakdown }: ScoreBreakdownPanelProps) {
  if (!breakdown) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-4 flex items-center justify-center h-32">
        <p className="text-gray-500 text-sm">Select a banner to see score breakdown</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-xl p-4 space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400 uppercase tracking-wide">Score Breakdown</p>
        <span className="text-white font-bold text-lg">{breakdown.total}<span className="text-gray-400 text-sm">/100</span></span>
      </div>
      <div className="space-y-3">
        {BARS.map(({ key, label, max }) => {
          const value = breakdown[key]
          const pct = (value / max) * 100
          return (
            <div key={key}>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-gray-300">{label}</span>
                <span className="text-xs text-gray-400">{value}/{max}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <motion.div className="h-full rounded-full" style={{ background: 'linear-gradient(90deg, #9333ea, #06b6d4)' }}
                  initial={{ width: 0 }} animate={{ width: `${pct}%` }}
                  transition={{ type: 'spring', stiffness: 80, damping: 18, delay: 0.1 }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

'use client'

import { motion } from 'framer-motion'
import { TimelineEntry } from '@/types'

interface ThinkingTimelineProps {
  entries: TimelineEntry[]
}

function formatDuration(ms: number): string {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`
}

function formatTime(iso: string): string {
  try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) }
  catch { return iso }
}

export default function ThinkingTimeline({ entries }: ThinkingTimelineProps) {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6 flex items-center justify-center h-24">
        <p className="text-gray-500 text-sm">No thinking timeline available</p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-6">
      <p className="text-xs text-gray-400 uppercase tracking-wide mb-4">Thinking Timeline</p>
      <div className="relative">
        <div className="absolute left-3 top-2 bottom-2 w-px bg-white/10" />
        <ul className="space-y-4 pl-10">
          {entries.map((entry, i) => (
            <motion.li key={entry.stepId}
              initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08, type: 'spring', stiffness: 200, damping: 22 }}
              className="relative"
            >
              <div className="absolute -left-7 top-1 w-2.5 h-2.5 rounded-full bg-purple-500 border-2 border-[#0a0a0f]" />
              <div className="flex items-start justify-between gap-2">
                <span className="text-white text-sm font-medium">{entry.label}</span>
                <div className="flex flex-col items-end flex-shrink-0">
                  <span className="text-cyan-400 text-xs font-semibold">{formatDuration(entry.durationMs)}</span>
                  <span className="text-gray-500 text-[10px]">{formatTime(entry.startedAt)}</span>
                </div>
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </div>
  )
}

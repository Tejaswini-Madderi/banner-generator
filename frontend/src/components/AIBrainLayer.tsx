'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { AIBrainData } from '@/types'

interface AIBrainLayerProps {
  brainData: AIBrainData | null | undefined
}

function getNodePosition(index: number, total: number, cx: number, cy: number, r: number) {
  const angle = (2 * Math.PI * index) / total - Math.PI / 2
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) }
}

export default function AIBrainLayer({ brainData }: AIBrainLayerProps) {
  const [tooltip, setTooltip] = useState<{ label: string; weight: number; x: number; y: number } | null>(null)

  if (!brainData) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-4 flex items-center justify-center h-40">
        <p className="text-gray-500 text-sm">Brain data unavailable</p>
      </div>
    )
  }

  const { nodes, edges } = brainData
  const svgW = 320, svgH = 260, cx = svgW / 2, cy = svgH / 2 - 10, r = 100
  const positions: Record<string, { x: number; y: number }> = {}
  nodes.forEach((node, i) => { positions[node.id] = getNodePosition(i, nodes.length, cx, cy, r) })

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-xl p-4 relative">
      <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">AI Brain Activity</p>
      <div className="relative">
        <svg width={svgW} height={svgH} className="w-full">
          {edges.map((edge, i) => {
            const src = positions[edge.source], tgt = positions[edge.target]
            if (!src || !tgt) return null
            return <line key={i} x1={src.x} y1={src.y} x2={tgt.x} y2={tgt.y} stroke="rgba(139,92,246,0.6)" strokeWidth={1.5} strokeOpacity={edge.strength} />
          })}
          {nodes.map((node) => {
            const pos = positions[node.id]
            if (!pos) return null
            const size = 24 + node.weight * 32
            const activated = node.weight > 0.5
            return (
              <g key={node.id}>
                {activated && (
                  <motion.circle cx={pos.x} cy={pos.y} r={size / 2 + 6} fill="rgba(168,85,247,0.15)"
                    animate={{ r: [size / 2 + 4, size / 2 + 10, size / 2 + 4] }}
                    transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
                <motion.circle cx={pos.x} cy={pos.y} r={size / 2}
                  fill={activated ? '#a855f7' : '#4b5563'} stroke={activated ? '#d8b4fe' : '#6b7280'} strokeWidth={1.5}
                  initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.05 }}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setTooltip({ label: node.label, weight: node.weight, x: pos.x, y: pos.y })}
                  onMouseLeave={() => setTooltip(null)}
                />
                <text x={pos.x} y={pos.y + size / 2 + 14} textAnchor="middle" fontSize={10} fill="#9ca3af">{node.label}</text>
              </g>
            )
          })}
        </svg>
        {tooltip && (
          <div className="absolute pointer-events-none z-10 px-2 py-1 rounded-lg bg-black/80 border border-white/10 text-white text-xs whitespace-nowrap"
            style={{ left: tooltip.x, top: tooltip.y - 36, transform: 'translateX(-50%)' }}>
            {tooltip.label}: {(tooltip.weight * 100).toFixed(0)}%
          </div>
        )}
      </div>
    </div>
  )
}

'use client'

import { useEffect, useState } from 'react'
import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BannerVariant } from '@/types'
import ScoreBreakdownPanel from './ScoreBreakdownPanel'

interface BannerPreviewModalProps {
  banner: BannerVariant | null
  onClose: () => void
}

export default function BannerPreviewModal({ banner, onClose }: BannerPreviewModalProps) {
  const [zoom, setZoom] = useState(1)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!banner) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [banner, onClose])

  useEffect(() => { setZoom(1) }, [banner])

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(banner?.imageUrl ?? '')
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard unavailable */ }
  }

  return (
    <AnimatePresence>
      {banner && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
          <motion.div className="relative z-10 w-full max-w-5xl rounded-2xl border border-white/10 bg-[#0f0f1a] shadow-2xl overflow-hidden"
            initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h2 className="text-white font-semibold">{banner.label} Preview</h2>
              <button onClick={onClose} className="text-gray-400 hover:text-white transition p-1 rounded-lg hover:bg-white/10">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex flex-col lg:flex-row gap-6 p-6">
              <div className="flex-1 flex flex-col gap-4">
                <div className="overflow-hidden rounded-xl border border-white/10 bg-black/30 flex items-center justify-center min-h-[240px]">
                  <motion.img src={banner.imageUrl} alt={banner.headline} className="max-w-full max-h-[480px] object-contain rounded-xl"
                    animate={{ scale: zoom }} transition={{ type: 'spring', stiffness: 200, damping: 22 }} />
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5">
                    <button onClick={() => setZoom((z) => Math.max(1, z - 0.5))} disabled={zoom <= 1} className="text-gray-300 hover:text-white disabled:opacity-30 transition">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" /></svg>
                    </button>
                    <span className="text-white text-xs w-8 text-center">{zoom}×</span>
                    <button onClick={() => setZoom((z) => Math.min(3, z + 0.5))} disabled={zoom >= 3} className="text-gray-300 hover:text-white disabled:opacity-30 transition">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                    </button>
                  </div>
                  <a href={banner.imageUrl} download className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs transition">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                    Download
                  </a>
                  <button onClick={handleShare} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white text-xs transition">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                    {copied ? 'Copied!' : 'Share'}
                  </button>
                </div>
              </div>
              <div className="lg:w-72 flex flex-col gap-4">
                <ScoreBreakdownPanel breakdown={banner.scoreBreakdown ?? null} />
                {banner.weaknesses.length > 0 && (
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-3">Weaknesses</p>
                    <div className="flex flex-wrap gap-2">
                      {banner.weaknesses.map((w) => (
                        <span key={w} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-400 text-xs">
                          <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>
                          {w}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

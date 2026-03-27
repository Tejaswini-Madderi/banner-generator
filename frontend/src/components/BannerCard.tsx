'use client'

import { motion } from 'framer-motion'
import { BannerVariant } from '@/types'

interface BannerCardProps {
  banner: BannerVariant
  isSelected: boolean
  onSelect: (id: string) => void
}

const VARIANT_THEMES: Record<string, {
  bg: string
  accent: string
  textColor: string
  badgeBg: string
  ctaBg: string
  ctaText: string
  border: string
}> = {
  bold: {
    bg: 'linear-gradient(135deg, #1a0533 0%, #3d0066 40%, #6600cc 100%)',
    accent: '#ff6600',
    textColor: '#ffffff',
    badgeBg: 'rgba(255,102,0,0.9)',
    ctaBg: 'linear-gradient(90deg, #ff6600, #ff9900)',
    ctaText: '#ffffff',
    border: '#ff6600',
  },
  minimal: {
    bg: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 100%)',
    accent: '#00d4ff',
    textColor: '#ffffff',
    badgeBg: 'rgba(0,212,255,0.9)',
    ctaBg: 'linear-gradient(90deg, #00d4ff, #0099cc)',
    ctaText: '#000000',
    border: '#00d4ff',
  },
  luxury: {
    bg: 'linear-gradient(135deg, #0a0800 0%, #1a1400 50%, #2a2000 100%)',
    accent: '#d4af37',
    textColor: '#f5e6c8',
    badgeBg: 'rgba(212,175,55,0.9)',
    ctaBg: 'linear-gradient(90deg, #d4af37, #b8960c)',
    ctaText: '#000000',
    border: '#d4af37',
  },
}

export default function BannerCard({ banner, isSelected, onSelect }: BannerCardProps) {
  const theme = VARIANT_THEMES[banner.id] ?? VARIANT_THEMES.bold

  return (
    <motion.div
      whileHover={{ scale: 1.02, boxShadow: `0 0 32px 4px ${theme.accent}55` }}
      transition={{ type: 'spring', stiffness: 300, damping: 22 }}
      onClick={() => onSelect(banner.id)}
      className={`relative overflow-hidden rounded-2xl cursor-pointer border-2 transition-colors duration-200`}
      style={{
        borderColor: isSelected ? theme.accent : 'transparent',
        aspectRatio: '16/9',
        minHeight: '200px',
      }}
    >
      {/* Background image - full bleed, primary */}
      {banner.imageUrl && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${banner.imageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      )}

      {/* Dark gradient overlay for text readability */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, rgba(0,0,0,0.5) 40%, rgba(0,0,0,0.85) 100%)`,
        }}
      />

      {/* Colored tint overlay matching variant theme */}
      <div className="absolute inset-0" style={{ background: theme.bg, opacity: 0.45 }} />

      {/* Decorative accent line */}
      <div className="absolute top-0 left-0 right-0 h-1" style={{ background: theme.accent }} />

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col justify-between p-4">
        {/* Top row: variant label + score */}
        <div className="flex items-start justify-between">
          <span
            className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest"
            style={{ background: theme.badgeBg, color: theme.ctaText }}
          >
            {banner.label}
          </span>
          <div
            className="flex flex-col items-center justify-center w-11 h-11 rounded-full border-2 text-center"
            style={{ borderColor: theme.accent, background: 'rgba(0,0,0,0.6)' }}
          >
            <span className="text-white text-sm font-bold leading-none">{banner.score}</span>
            <span className="text-[9px] leading-none" style={{ color: theme.accent }}>/100</span>
          </div>
        </div>

        {/* Main text content */}
        <div className="flex-1 flex flex-col justify-center py-2">
          {/* Headline */}
          <h3
            className="font-black leading-tight mb-1"
            style={{
              color: theme.textColor,
              fontSize: 'clamp(14px, 2.5vw, 22px)',
              textShadow: `0 2px 8px rgba(0,0,0,0.8)`,
              letterSpacing: '-0.02em',
            }}
          >
            {banner.headline}
          </h3>

          {/* Accent divider */}
          <div className="w-12 h-0.5 my-1.5 rounded-full" style={{ background: theme.accent }} />

          {/* Subtext */}
          <p
            className="text-xs leading-relaxed opacity-90"
            style={{
              color: theme.textColor,
              textShadow: '0 1px 4px rgba(0,0,0,0.8)',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {banner.subtext}
          </p>
        </div>

        {/* Bottom row: CTA + A/B chip */}
        <div className="flex items-center justify-between gap-2">
          <span
            className="px-3 py-1.5 rounded-full text-xs font-bold"
            style={{ background: theme.ctaBg, color: theme.ctaText, boxShadow: `0 2px 8px ${theme.accent}44` }}
          >
            {banner.ctaText}
          </span>
          <span
            className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold"
            style={{ background: 'rgba(0,0,0,0.6)', color: theme.accent, border: `1px solid ${theme.accent}66` }}
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            {banner.abPrediction.toFixed(1)}%
          </span>
        </div>
      </div>

      {/* Selected ring */}
      {isSelected && (
        <div className="absolute inset-0 rounded-2xl pointer-events-none" style={{ boxShadow: `inset 0 0 0 2px ${theme.accent}` }} />
      )}
    </motion.div>
  )
}

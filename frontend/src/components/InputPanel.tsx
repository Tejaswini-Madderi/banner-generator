'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CampaignInput } from '@/types'

const schema = z.object({
  campaignName: z.string().min(1, 'Campaign name is required').max(100, 'Max 100 characters'),
  platform: z.enum(['instagram', 'linkedin', 'twitter']),
  tone: z.enum(['professional', 'casual', 'exciting']),
  audience: z.enum(['youth', 'business', 'general']),
  emotion: z.enum(['urgent', 'luxury', 'friendly']),
  bannerDescription: z.string().max(300).optional(),
})

interface InputPanelProps {
  onGenerate: (input: CampaignInput) => Promise<void>
  isGenerating: boolean
}

const selectClass =
  'w-full rounded-lg bg-white/5 border border-[#1e1e2e] text-white px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition appearance-none disabled:opacity-50 disabled:cursor-not-allowed'

const inputClass =
  'w-full rounded-lg bg-white/5 border border-[#1e1e2e] text-white placeholder-gray-500 px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition disabled:opacity-50 disabled:cursor-not-allowed'

export default function InputPanel({ onGenerate, isGenerating }: InputPanelProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CampaignInput>({ resolver: zodResolver(schema) })

  const onSubmit = (data: CampaignInput) => onGenerate(data)

  return (
    <div className="rounded-2xl border border-[#1e1e2e] bg-white/5 backdrop-blur-xl p-6 shadow-2xl">
      <h2 className="text-lg font-semibold text-white mb-5">Campaign Setup</h2>

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* Campaign Name */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Campaign Name</label>
          <input
            {...register('campaignName')}
            type="text"
            placeholder="e.g. Summer Sale 2025"
            disabled={isGenerating}
            className={inputClass}
          />
          {errors.campaignName && (
            <p className="mt-1.5 text-xs text-red-400">{errors.campaignName.message}</p>
          )}
        </div>

        {/* Platform */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Platform</label>
          <select {...register('platform')} disabled={isGenerating} className={selectClass}>
            <option value="instagram">Instagram</option>
            <option value="linkedin">LinkedIn</option>
            <option value="twitter">Twitter</option>
          </select>
        </div>

        {/* Tone */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Tone</label>
          <select {...register('tone')} disabled={isGenerating} className={selectClass}>
            <option value="professional">Professional</option>
            <option value="casual">Casual</option>
            <option value="exciting">Exciting</option>
          </select>
        </div>

        {/* Audience */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Audience</label>
          <select {...register('audience')} disabled={isGenerating} className={selectClass}>
            <option value="youth">Youth</option>
            <option value="business">Business</option>
            <option value="general">General</option>
          </select>
        </div>

        {/* Emotion */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">Emotion</label>
          <select {...register('emotion')} disabled={isGenerating} className={selectClass}>
            <option value="urgent">Urgent</option>
            <option value="luxury">Luxury</option>
            <option value="friendly">Friendly</option>
          </select>
        </div>

        {/* Banner Description */}
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1.5">
            Banner Description <span className="text-gray-500 text-xs">(optional)</span>
          </label>
          <textarea
            {...register('bannerDescription')}
            placeholder="e.g. Show festive Diwali diyas with fireworks, warm golden tones, celebration mood..."
            disabled={isGenerating}
            rows={3}
            className="w-full rounded-lg bg-white/5 border border-[#1e1e2e] text-white placeholder-gray-500 px-4 py-2.5 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition disabled:opacity-50 disabled:cursor-not-allowed resize-none"
          />
          {errors.bannerDescription && (
            <p className="mt-1.5 text-xs text-red-400">{errors.bannerDescription.message}</p>
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isGenerating}
          className="w-full py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-semibold text-sm hover:opacity-90 transition disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
        >
          {isGenerating ? (
            <>
              <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Generating…
            </>
          ) : (
            'Generate Banners'
          )}
        </button>
      </form>
    </div>
  )
}

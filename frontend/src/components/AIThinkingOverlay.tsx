'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface AIThinkingProps {
  isActive: boolean
  onComplete: () => void
}

const STEPS = [
  { label: 'Analyzing audience...', duration: 800 },
  { label: 'Understanding platform...', duration: 700 },
  { label: 'Applying psychology triggers...', duration: 900 },
  { label: 'Generating visuals...', duration: 1200 },
  { label: 'Optimizing for engagement...', duration: 600 },
]

const TOTAL_DURATION = STEPS.reduce((sum, s) => sum + s.duration, 0)

export default function AIThinkingOverlay({ isActive, onComplete }: AIThinkingProps) {
  const [currentStep, setCurrentStep] = useState(-1)
  const [completedSteps, setCompletedSteps] = useState<number[]>([])
  const [progress, setProgress] = useState(0)
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    if (!isActive) {
      setCurrentStep(-1)
      setCompletedSteps([])
      setProgress(0)
      timeoutsRef.current.forEach(clearTimeout)
      timeoutsRef.current = []
      return
    }

    let elapsed = 0

    STEPS.forEach((step, index) => {
      // Start step
      const startTimeout = setTimeout(() => {
        setCurrentStep(index)
        setProgress(Math.round((elapsed / TOTAL_DURATION) * 100))
      }, elapsed)
      timeoutsRef.current.push(startTimeout)

      elapsed += step.duration

      // Complete step
      const endTimeout = setTimeout(() => {
        setCompletedSteps((prev) => [...prev, index])
        setProgress(Math.round((elapsed / TOTAL_DURATION) * 100))

        if (index === STEPS.length - 1) {
          const doneTimeout = setTimeout(() => {
            onComplete()
          }, 300)
          timeoutsRef.current.push(doneTimeout)
        }
      }, elapsed)
      timeoutsRef.current.push(endTimeout)
    })

    return () => {
      timeoutsRef.current.forEach(clearTimeout)
      timeoutsRef.current = []
    }
  }, [isActive, onComplete])

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="relative w-full max-w-md mx-4 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-xl p-8 shadow-2xl"
          >
            {/* Header */}
            <div className="mb-8 text-center">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-purple-600 to-cyan-500 mb-4">
                <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                  />
                </svg>
              </div>
              <h2 className="text-xl font-bold text-white">AI is thinking…</h2>
              <p className="text-sm text-gray-400 mt-1">Crafting your perfect banner</p>
            </div>

            {/* Steps */}
            <motion.ul
              className="space-y-3 mb-8"
              initial="hidden"
              animate="visible"
              variants={{
                visible: { transition: { staggerChildren: 0.15 } },
                hidden: {},
              }}
            >
              {STEPS.map((step, index) => {
                const isDone = completedSteps.includes(index)
                const isRunning = currentStep === index && !isDone

                return (
                  <motion.li
                    key={step.label}
                    variants={{
                      hidden: { opacity: 0, x: -16 },
                      visible: { opacity: 1, x: 0 },
                    }}
                    transition={{ duration: 0.3 }}
                    className="flex items-center gap-3"
                  >
                    {/* Icon */}
                    <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                      {isDone ? (
                        <motion.div
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                        >
                          <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                        </motion.div>
                      ) : isRunning ? (
                        <svg className="animate-spin w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-white/20" />
                      )}
                    </div>

                    {/* Label */}
                    <span
                      className={`text-sm transition-colors duration-300 ${
                        isDone
                          ? 'text-green-400'
                          : isRunning
                          ? 'text-white font-medium'
                          : 'text-gray-500'
                      }`}
                    >
                      {step.label}
                    </span>
                  </motion.li>
                )
              })}
            </motion.ul>

            {/* Progress bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Progress</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-purple-600 to-cyan-500"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

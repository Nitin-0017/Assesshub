import { useEffect, useState } from 'react'

function getPrefersReducedMotion() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function NumberTicker({
  value,
  duration = 650,
  suffix = '',
}: {
  value: number
  duration?: number
  suffix?: string
}) {
  const [display, setDisplay] = useState(() =>
    getPrefersReducedMotion() || value === 0 ? value : 0,
  )

  useEffect(() => {
    if (getPrefersReducedMotion() || value === 0) {
      return
    }

    let rafId = 0
    const start = performance.now()

    const tick = (now: number) => {
      const elapsed = now - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(Math.round(eased * value))
      if (progress < 1) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [value, duration])

  const shownValue = getPrefersReducedMotion() || value === 0 ? value : display

  return (
    <span className="tabular-nums">
      {shownValue}
      {suffix}
    </span>
  )
}

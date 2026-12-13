import { useEffect, useRef, useState } from 'react'

/**
 * The page background is water. Scrolling down dives deeper (the water darkens, the light fades),
 * past the middle of the page you come back up towards the surface. Light ripples drift slowly.
 * Kept light enough that all text stays readable; motion stops for people who ask for reduced motion.
 */
export default function Water() {
  const ref = useRef<HTMLDivElement>(null)
  const [gauge, setGauge] = useState<{ m: number; up: boolean } | null>(null)
  useEffect(() => {
    let raf = 0, hide = 0, last = 0
    const update = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const f = max > 40 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      const depth = f < 0.5 ? f * 2 : 2 - f * 2 // down to touchdown in the middle, then back up
      ref.current?.style.setProperty('--depth', depth.toFixed(3))
      if (max > 40 && Math.abs(window.scrollY - last) > 2) {
        setGauge({ m: Math.round(depth * 100), up: window.scrollY > max / 2 })
        window.clearTimeout(hide); hide = window.setTimeout(() => setGauge(null), 1200)
      }
      last = window.scrollY
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', on, { passive: true }); window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); clearTimeout(hide) }
  }, [])
  return (
    <>
      <div ref={ref} aria-hidden className="water" />
      {gauge && (
        <div aria-hidden className="pointer-events-none fixed bottom-4 right-4 z-20 rounded-full bg-navy/80 px-3 py-1 text-xs font-semibold text-[#FAF8F5] backdrop-blur">
          {gauge.m === 0 ? 'Surface' : gauge.m === 100 ? 'Touchdown · 100 m' : `${gauge.up ? '↑' : '↓'} ${gauge.m} m`}
        </div>
      )}
    </>
  )
}

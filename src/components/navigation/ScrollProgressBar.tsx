import { memo, useEffect, useRef } from 'react'
import { loadGsap } from '@/animations'
import { useReducedMotion } from '@/hooks'

/**
 * GPU-composited top scroll progress bar using scaleX (zero layout shifts).
 */
export const ScrollProgressBar = memo(function ScrollProgressBar() {
  const barRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const bar = barRef.current
    if (!bar || reducedMotion) return

    let disposed = false
    let revertCtx: (() => void) | null = null

    void loadGsap().then(({ gsap }) => {
      if (disposed || !bar.isConnected) return

      const ctx = gsap.context(() => {
        gsap.fromTo(
          bar,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: document.documentElement,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.15,
            },
          },
        )
      })

      revertCtx = () => ctx.revert()
    })

    return () => {
      disposed = true
      revertCtx?.()
    }
  }, [reducedMotion])

  if (reducedMotion) return null

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left scale-x-0 bg-lime cx-gpu"
      />
    </div>
  )
})


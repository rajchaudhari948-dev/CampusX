import type Lenis from 'lenis'
import { loadGsap } from './gsapLoader'

export interface SmoothScrollController {
  lenis: Lenis
  destroy: () => void
}

/**
 * Dynamically initializes Lenis smooth scrolling synced with GSAP's ticker.
 * Configured with `syncTouch: false` to preserve native Android/iOS touch momentum.
 */
export async function createSmoothScroll(options?: {
  reducedMotion?: boolean
}): Promise<SmoothScrollController | null> {
  if (options?.reducedMotion || typeof window === 'undefined') {
    return null
  }

  const [{ default: LenisCtor }, { gsap, ScrollTrigger }] = await Promise.all([
    import('lenis'),
    loadGsap(),
  ])

  const lenis = new LenisCtor({
    duration: 1.05,
    easing: (t) => Math.min(1, 1.001 - 2 ** (-10 * t)),
    smoothWheel: true,
    syncTouch: false,
    touchMultiplier: 1,
  })

  const onScroll = () => {
    ScrollTrigger.update()
  }
  lenis.on('scroll', onScroll)

  const tick = (time: number) => {
    lenis.raf(time * 1000)
  }

  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)

  return {
    lenis,
    destroy: () => {
      lenis.off('scroll', onScroll)
      gsap.ticker.remove(tick)
      lenis.destroy()
    },
  }
}

import { useMemo, type ReactNode } from 'react'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useSmoothScroll } from '@/hooks/useSmoothScroll'
import { MotionContext, type MotionContextValue } from './contextInstances'

export function MotionProvider({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion()
  const isMobile = useMediaQuery('(max-width: 767px)')
  const isCoarsePointer = useMediaQuery('(pointer: coarse)')

  // Enable Lenis smooth wheel scrolling on desktop when reduced motion is off;
  // touch devices keep native momentum via syncTouch: false.
  const smoothScrollRef = useSmoothScroll(!reducedMotion)

  const value = useMemo<MotionContextValue>(
    () => ({
      reducedMotion,
      isMobile,
      isCoarsePointer,
      scrollToTop: () => {
        if (smoothScrollRef.current?.lenis) {
          smoothScrollRef.current.lenis.scrollTo(0, { immediate: reducedMotion })
        } else {
          window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
        }
      },
    }),
    [reducedMotion, isMobile, isCoarsePointer, smoothScrollRef],
  )

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>
}

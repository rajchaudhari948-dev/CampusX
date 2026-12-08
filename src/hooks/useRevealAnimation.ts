import { useEffect, useRef } from 'react'
import { animateSectionReveal, type RevealOptions } from '@/animations'
import { useMediaQuery } from './useMediaQuery'
import { useReducedMotion } from './useReducedMotion'

export function useRevealAnimation<T extends HTMLElement>(
  options: Omit<RevealOptions, 'reducedMotion' | 'isMobile'> = {},
) {
  const ref = useRef<T | null>(null)
  const reducedMotion = useReducedMotion()
  const isMobile = useMediaQuery('(max-width: 767px)')

  const { y, duration, delay, stagger, childSelector } = options

  useEffect(() => {
    const element = ref.current
    if (!element || reducedMotion) return

    return animateSectionReveal(element, {
      y,
      duration,
      delay,
      stagger,
      childSelector,
      reducedMotion,
      isMobile,
    })
  }, [y, duration, delay, stagger, childSelector, reducedMotion, isMobile])

  return ref
}

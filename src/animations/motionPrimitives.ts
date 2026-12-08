import { loadGsap } from './gsapLoader'

export interface RevealOptions {
  y?: number
  duration?: number
  delay?: number
  stagger?: number
  childSelector?: string
  reducedMotion?: boolean
  isMobile?: boolean
}

export interface MotionEnvOptions {
  reducedMotion?: boolean
  isMobile?: boolean
}

/**
 * Staggers above-the-fold hero typography and architectural elements using GPU transforms only.
 */
export function animateHeroEntrance(
  container: HTMLElement,
  options: MotionEnvOptions = {},
): () => void {
  if (options.reducedMotion) {
    return () => undefined
  }

  let disposed = false
  let revertCtx: (() => void) | null = null
  const isMobile = Boolean(options.isMobile)

  void loadGsap().then(({ gsap }) => {
    if (disposed || !container.isConnected) return

    const ctx = gsap.context(() => {
      const lines = container.querySelectorAll('[data-hero-line]')
      const floats = container.querySelectorAll('[data-hero-float]')

      if (lines.length > 0) {
        gsap.from(lines, {
          y: isMobile ? 16 : 28,
          opacity: 0,
          duration: isMobile ? 0.45 : 0.7,
          stagger: isMobile ? 0.06 : 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        })
      }

      if (floats.length > 0) {
        gsap.from(floats, {
          y: isMobile ? 12 : 22,
          scale: 0.97,
          opacity: 0,
          duration: isMobile ? 0.45 : 0.75,
          delay: 0.15,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        })
      }
    }, container)

    revertCtx = () => ctx.revert()
  })

  return () => {
    disposed = true
    revertCtx?.()
  }
}

/**
 * GPU-only reveal animation (transform + opacity).
 * Returns a synchronous cleanup function safe to invoke even before GSAP finishes loading.
 */
export function animateSectionReveal(
  container: HTMLElement,
  options: RevealOptions = {},
): () => void {
  if (options.reducedMotion) {
    return () => undefined
  }

  let disposed = false
  let revertCtx: (() => void) | null = null

  const yOffset = options.isMobile ? 12 : (options.y ?? 20)
  const duration = options.isMobile ? 0.35 : (options.duration ?? 0.55)

  void loadGsap().then(({ gsap }) => {
    if (disposed || !container.isConnected) return

    const ctx = gsap.context(() => {
      const targets = options.childSelector
        ? container.querySelectorAll(options.childSelector)
        : container

      gsap.from(targets, {
        y: yOffset,
        opacity: 0,
        duration,
        delay: options.delay ?? 0,
        stagger: options.isMobile ? 0.04 : (options.stagger ?? 0.08),
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: container,
          start: 'top 90%',
          once: true,
        },
      })
    }, container)

    revertCtx = () => ctx.revert()
  })

  return () => {
    disposed = true
    revertCtx?.()
  }
}

/**
 * Subtle desktop-only scrubbed parallax (transform: translateY only).
 * Automatically bypassed on mobile and reduced-motion devices.
 */
export function animateSubtleParallax(
  element: HTMLElement,
  options: MotionEnvOptions & { yOffset?: number } = {},
): () => void {
  if (options.reducedMotion || options.isMobile) {
    return () => undefined
  }

  let disposed = false
  let revertCtx: (() => void) | null = null
  const yOffset = options.yOffset ?? -24

  void loadGsap().then(({ gsap }) => {
    if (disposed || !element.isConnected) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        element,
        { y: -yOffset * 0.5 },
        {
          y: yOffset * 0.5,
          ease: 'none',
          scrollTrigger: {
            trigger: element,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.4,
          },
        },
      )
    }, element)

    revertCtx = () => ctx.revert()
  })

  return () => {
    disposed = true
    revertCtx?.()
  }
}

/**
 * Animates numeric stat counters inside a container once on scroll entry.
 */
export function animateCounters(
  container: HTMLElement,
  options: { reducedMotion?: boolean } = {},
): () => void {
  if (options.reducedMotion) {
    return () => undefined
  }

  let disposed = false
  let revertCtx: (() => void) | null = null

  void loadGsap().then(({ gsap, ScrollTrigger }) => {
    if (disposed || !container.isConnected) return

    const nodes = Array.from(container.querySelectorAll<HTMLElement>('[data-counter-target]'))
    if (nodes.length === 0) return

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: container,
        start: 'top 90%',
        once: true,
        onEnter: () => {
          for (const node of nodes) {
            const target = Number.parseFloat(node.dataset.counterTarget ?? '0')
            const decimals = Number.parseInt(node.dataset.counterDecimals ?? '0', 10)
            const suffix = node.dataset.counterSuffix ?? ''
            const state = { value: 0 }

            gsap.to(state, {
              value: target,
              duration: 1.15,
              ease: 'power2.out',
              onUpdate: () => {
                node.textContent = `${state.value.toFixed(decimals)}${suffix}`
              },
            })
          }
        },
      })
    }, container)

    revertCtx = () => ctx.revert()
  })

  return () => {
    disposed = true
    revertCtx?.()
  }
}

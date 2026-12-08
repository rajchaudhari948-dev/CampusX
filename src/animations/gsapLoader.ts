import type gsapType from 'gsap'
import type { ScrollTrigger as ScrollTriggerType } from 'gsap/ScrollTrigger'

export interface GsapBundle {
  gsap: typeof gsapType
  ScrollTrigger: typeof ScrollTriggerType
}

let gsapPromise: Promise<GsapBundle> | null = null

/**
 * Lazily loads GSAP and ScrollTrigger once per session and registers the plugin.
 */
export async function loadGsap(): Promise<GsapBundle> {
  if (!gsapPromise) {
    gsapPromise = Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(
      ([gsapMod, stMod]) => {
        const gsap = gsapMod.gsap ?? gsapMod.default
        const ScrollTrigger = stMod.ScrollTrigger
        gsap.registerPlugin(ScrollTrigger)
        ScrollTrigger.config({ ignoreMobileResize: true })
        return { gsap, ScrollTrigger }
      },
    )
  }
  return gsapPromise
}

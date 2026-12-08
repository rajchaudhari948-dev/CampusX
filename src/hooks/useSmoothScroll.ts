import { useEffect, useRef } from 'react'
import { createSmoothScroll, type SmoothScrollController } from '@/animations'
import { useReducedMotion } from './useReducedMotion'

export function useSmoothScroll(enabled = true) {
  const reducedMotion = useReducedMotion()
  const controllerRef = useRef<SmoothScrollController | null>(null)

  useEffect(() => {
    if (!enabled || reducedMotion) {
      return
    }

    let disposed = false

    void createSmoothScroll({ reducedMotion }).then((ctrl) => {
      if (disposed) {
        ctrl?.destroy()
        return
      }
      controllerRef.current = ctrl
    })

    return () => {
      disposed = true
      controllerRef.current?.destroy()
      controllerRef.current = null
    }
  }, [enabled, reducedMotion])

  return controllerRef
}

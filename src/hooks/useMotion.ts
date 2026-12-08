import { useContext } from 'react'
import { MotionContext, type MotionContextValue } from '@/contexts/contextInstances'

export function useMotion(): MotionContextValue {
  const context = useContext(MotionContext)
  if (!context) {
    throw new Error('useMotion must be used within a MotionProvider')
  }
  return context
}

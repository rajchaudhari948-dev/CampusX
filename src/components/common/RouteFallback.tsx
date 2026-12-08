import { memo } from 'react'
import { LoadingState } from '@/components/ui'

export const RouteFallback = memo(function RouteFallback() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <LoadingState label="Loading route chunk..." />
    </div>
  )
})

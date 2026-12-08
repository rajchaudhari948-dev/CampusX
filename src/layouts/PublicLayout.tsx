import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { ErrorBoundary, RouteFallback } from '@/components/common'
import { EditorialFooter, EditorialNavbar } from '@/components/navigation'

export function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-ivory text-charcoal">
      <EditorialNavbar />
      <main className="flex-1">
        <ErrorBoundary fallbackTitle="Public page error">
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <EditorialFooter />
    </div>
  )
}

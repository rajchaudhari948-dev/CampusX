import { Suspense, useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Menu } from 'lucide-react'
import { ErrorBoundary, RouteFallback } from '@/components/common'
import { WorkspaceSidebar } from '@/components/navigation'
import { Badge } from '@/components/ui'
import { useAuth } from '@/hooks'
import type { UserRole } from '@/types'

export interface WorkspaceLayoutProps {
  workspace: UserRole
}

export function WorkspaceLayout({ workspace }: WorkspaceLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { isConfigured, user } = useAuth()

  const handleCloseMobile = useCallback(() => {
    setMobileOpen(false)
  }, [])

  return (
    <div className="flex min-h-dvh bg-ivory text-charcoal">
      <WorkspaceSidebar
        workspace={workspace}
        mobileOpen={mobileOpen}
        onCloseMobile={handleCloseMobile}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-charcoal bg-ivory/95 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open workspace navigation"
              className="inline-flex h-9 w-9 items-center justify-center border border-charcoal bg-white/80 text-charcoal lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="font-mono text-xs uppercase tracking-widest text-charcoal/70">
              {workspace === 'admin' ? 'ADMIN // OPERATIONS' : 'STUDENT // PORTAL'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isConfigured ? (
              <Badge variant="outline">SUPABASE_UNCONFIGURED</Badge>
            ) : user ? (
              <Badge variant="lime">{user.role.toUpperCase()}</Badge>
            ) : (
              <Badge variant="neutral">GUEST_SESSION</Badge>
            )}
          </div>
        </header>

        {!isConfigured ? (
          <div
            role="status"
            className="border-b border-charcoal bg-soft-grey/60 px-4 py-2 font-mono text-[11px] text-charcoal sm:px-6 lg:px-8"
          >
            ENV NOTICE: Configure <code>VITE_SUPABASE_URL</code> and{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> in <code>.env.local</code> to enable live data and
            authenticated sessions.
          </div>
        ) : null}

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">
            <ErrorBoundary fallbackTitle="Workspace module error">
              <Suspense fallback={<RouteFallback />}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  )
}

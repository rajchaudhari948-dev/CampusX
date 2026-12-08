import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { LoadingState } from '@/components/ui'
import { useAuth } from '@/hooks'
import type { UserRole } from '@/types'

export interface ProtectedRouteProps {
  children: ReactNode
  allowedRoles?: UserRole[]
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <LoadingState label="Verifying campus session..." />
      </div>
    )
  }

  // Redirect all unauthenticated visitors (including when Supabase env is unconfigured)
  if (!user) {
    const loginPath = allowedRoles?.includes('admin') && !allowedRoles.includes('student')
      ? '/admin/login'
      : '/login'
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />
  }

  // Enforce strict role-based authorization
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallbackRoute = user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'
    return <Navigate to={fallbackRoute} replace />
  }

  return <>{children}</>
}

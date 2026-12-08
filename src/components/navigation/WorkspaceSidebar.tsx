import { memo } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  BarChart3,
  Bot,
  CalendarPlus,
  Compass,
  FileWarning,
  LayoutGrid,
  LogOut,
  MapPin,
  ShieldCheck,
  UserCog,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/hooks'
import type { NavItem, UserRole } from '@/types'

const STUDENT_NAV: NavItem[] = [
  { label: 'Overview', path: '/student/dashboard', icon: LayoutGrid, code: '01' },
  { label: 'AI Assistant', path: '/student/assistant', icon: Bot, code: '02' },
  { label: 'Complaints', path: '/student/complaints', icon: FileWarning, code: '03' },
  { label: 'Opportunities', path: '/student/opportunities', icon: Compass, code: '04' },
  { label: 'Campus Map', path: '/student/map', icon: MapPin, code: '05' },
  { label: 'Profile', path: '/student/profile', icon: UserCog, code: '06' },
]

const ADMIN_NAV: NavItem[] = [
  { label: 'Overview', path: '/admin/dashboard', icon: ShieldCheck, code: '01' },
  { label: 'Complaints', path: '/admin/complaints', icon: FileWarning, code: '02' },
  { label: 'AI Insights', path: '/admin/analytics', icon: BarChart3, code: '03' },
  { label: 'Students', path: '/admin/students', icon: Users, code: '04' },
  { label: 'Events', path: '/admin/events', icon: CalendarPlus, code: '05' },
]

export interface WorkspaceSidebarProps {
  workspace: UserRole
  mobileOpen: boolean
  onCloseMobile: () => void
}

export const WorkspaceSidebar = memo(function WorkspaceSidebar({
  workspace,
  mobileOpen,
  onCloseMobile,
}: WorkspaceSidebarProps) {
  const { user, signOut } = useAuth()
  const items = workspace === 'admin' ? ADMIN_NAV : STUDENT_NAV

  return (
    <>
      {mobileOpen ? (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-charcoal/50 lg:hidden"
        />
      ) : null}

      <aside
        aria-label={`${workspace} workspace navigation`}
        className={[
          'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-charcoal bg-forest text-ivory',
          'transition-transform duration-200 ease-out cx-gpu lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
      >
        <div className="flex h-16 items-center justify-between border-b border-ivory/15 px-5">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-heading text-base font-bold tracking-tight text-ivory"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center bg-lime font-mono text-xs font-bold text-charcoal">
              CX
            </span>
            <span>CAMPUSX</span>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="inline-flex h-8 w-8 items-center justify-center border border-ivory/25 text-ivory lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-ivory/15 px-5 py-3">
          <p className="font-mono text-[11px] uppercase tracking-widest text-lime">
            {workspace === 'admin' ? 'ADMINISTRATION_NODE' : 'STUDENT_WORKSPACE'}
          </p>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  [
                    'flex items-center justify-between border px-3 py-2.5 text-sm transition-colors',
                    isActive
                      ? 'border-charcoal bg-lime font-semibold text-charcoal'
                      : 'border-transparent text-ivory/85 hover:border-ivory/20 hover:bg-white/5',
                  ].join(' ')
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="font-heading tracking-tight">{item.label}</span>
                </span>
                <span className="font-mono text-[11px] opacity-70">{item.code}</span>
              </NavLink>
            )
          })}
        </nav>

        <div className="border-t border-ivory/15 p-4 space-y-3">
          {user ? (
            <div className="flex items-center justify-between gap-2 border border-ivory/20 bg-charcoal/40 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate font-heading text-xs font-semibold text-ivory">
                  {user.fullName}
                </p>
                <p className="truncate font-mono text-[10px] text-ivory/70">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                aria-label="Sign out"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-ivory/25 text-ivory hover:bg-lime hover:text-charcoal"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              onClick={onCloseMobile}
              className="block w-full border border-lime/60 px-3 py-2 text-center font-mono text-xs uppercase tracking-wider text-lime hover:bg-lime hover:text-charcoal"
            >
              Sign In
            </Link>
          )}
        </div>
      </aside>
    </>
  )
})

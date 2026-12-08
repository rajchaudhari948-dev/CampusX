import { memo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '@/hooks'
import { ScrollProgressBar } from './ScrollProgressBar'

const NAV_ITEMS = [
  { label: 'Home', hash: '#hero' },
  { label: 'Experience', hash: '#problems' },
  { label: 'Intelligence', hash: '#intelligence' },
  { label: 'Opportunities', hash: '#opportunities' },
  { label: 'About', hash: '#ecosystem' },
] as const

export const EditorialNavbar = memo(function EditorialNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const workspacePath = user?.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'

  const handleAnchorClick = (hash: string) => {
    setMobileOpen(false)
    if (location.pathname !== '/') {
      navigate(`/${hash}`)
      return
    }
    const target = document.querySelector(hash)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal bg-ivory/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => handleAnchorClick('#hero')}
          className="flex items-center gap-2.5 font-heading text-lg font-bold tracking-tight text-charcoal"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center bg-forest font-mono text-xs font-bold text-lime">
            CX
          </span>
          <span>CAMPUSX</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.hash}
              type="button"
              onClick={() => handleAnchorClick(item.hash)}
              className="cursor-pointer font-mono text-xs uppercase tracking-wider text-charcoal/80 transition-colors hover:text-forest"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <Link
                to={workspacePath}
                className="border border-charcoal bg-lime px-4 py-2 font-heading text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-forest hover:text-ivory"
              >
                {user.role === 'admin' ? 'Admin Console' : 'Student Portal'}
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex cursor-pointer items-center gap-1.5 border border-charcoal px-4 py-2 font-heading text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-charcoal hover:text-ivory"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="border border-charcoal px-4 py-2 font-heading text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-charcoal hover:text-ivory"
              >
                Student Login
              </Link>
              <Link
                to="/register"
                className="border border-charcoal bg-lime px-4 py-2 font-heading text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-forest hover:text-ivory"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center border border-charcoal bg-white/80 text-charcoal lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-charcoal bg-ivory px-4 py-5 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.hash}
                type="button"
                onClick={() => handleAnchorClick(item.hash)}
                className="border-l-2 border-soft-grey py-1.5 pl-3 text-left font-mono text-xs uppercase tracking-wider text-charcoal hover:border-forest hover:text-forest"
              >
                {item.label}
              </button>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-soft-grey pt-3">
              {user ? (
                <>
                  <Link
                    to={workspacePath}
                    onClick={() => setMobileOpen(false)}
                    className="border border-charcoal bg-lime py-2.5 text-center font-heading text-xs font-semibold uppercase tracking-wider text-charcoal"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false)
                      void signOut()
                    }}
                    className="border border-charcoal py-2.5 text-center font-heading text-xs font-semibold uppercase tracking-wider text-charcoal"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="border border-charcoal py-2.5 text-center font-heading text-xs font-semibold uppercase tracking-wider text-charcoal"
                  >
                    Student Login
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="border border-charcoal bg-lime py-2.5 text-center font-heading text-xs font-semibold uppercase tracking-wider text-charcoal"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      ) : null}

      <ScrollProgressBar />
    </header>
  )
})

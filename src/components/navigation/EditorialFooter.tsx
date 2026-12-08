import { memo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'

const CURRENT_YEAR = new Date().getFullYear()

const FOOTER_NAV = [
  { label: 'Home', hash: '#hero' },
  { label: 'Experience', hash: '#problems' },
  { label: 'Intelligence', hash: '#intelligence' },
  { label: 'Opportunities', hash: '#opportunities' },
  { label: 'About', hash: '#ecosystem' },
] as const

const PLATFORM_ROUTES = [
  { label: 'Student Login', to: '/login' },
  { label: 'Get Started', to: '/register' },
  { label: 'Admin Login', to: '/admin/login' },
  { label: 'Student Portal', to: '/student/dashboard' },
  { label: 'Admin Console', to: '/admin/dashboard' },
] as const

const SOCIAL_LINKS = [
  { label: 'GitHub', href: 'https://github.com' },
  { label: 'X / Twitter', href: 'https://x.com' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com' },
  { label: 'Contact', href: 'mailto:hello@campusx.edu' },
] as const

export const EditorialFooter = memo(function EditorialFooter() {
  return (
    <footer className="border-t border-charcoal bg-charcoal text-ivory">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 border-b border-ivory/15 pb-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-heading text-xl font-bold tracking-tight text-ivory"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center bg-lime font-mono text-xs font-bold text-charcoal">
                CX
              </span>
              <span>CAMPUSX</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-ivory/75">
              An AI-powered Smart Campus Ecosystem uniting student workflows, campus navigation,
              grievance triage, and institutional analytics.
            </p>
            <p className="font-mono text-[11px] uppercase tracking-widest text-lime">
              SYSTEM ARCHITECTURE // PHASE 01
            </p>
          </div>

          <div className="space-y-3 md:col-span-2">
            <p className="font-mono text-xs uppercase tracking-widest text-ivory/55">
              Navigation
            </p>
            <ul className="space-y-2 text-sm">
              {FOOTER_NAV.map((item) => (
                <li key={item.hash}>
                  <Link
                    to={`/${item.hash}`}
                    onClick={() => {
                      const el = document.querySelector(item.hash)
                      el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }}
                    className="text-ivory/85 transition-colors hover:text-lime"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-3">
            <p className="font-mono text-xs uppercase tracking-widest text-ivory/55">
              Platform
            </p>
            <ul className="space-y-2 text-sm">
              {PLATFORM_ROUTES.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="text-ivory/85 transition-colors hover:text-lime"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3 md:col-span-2">
            <p className="font-mono text-xs uppercase tracking-widest text-ivory/55">
              Connect
            </p>
            <ul className="space-y-2 text-sm">
              {SOCIAL_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target={item.href.startsWith('http') ? '_blank' : undefined}
                    rel={item.href.startsWith('http') ? 'noreferrer' : undefined}
                    className="inline-flex items-center gap-1 text-ivory/85 transition-colors hover:text-lime"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-6 text-xs text-ivory/65 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono uppercase tracking-wider">
            © {CURRENT_YEAR} CAMPUSX. ALL RIGHTS RESERVED.
          </p>
          <p className="font-mono uppercase tracking-wider">
            BUILT FOR STUDENTS, FACULTY &amp; ADMINISTRATION
          </p>
        </div>
      </div>
    </footer>
  )
})

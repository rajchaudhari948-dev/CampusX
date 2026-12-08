import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckSquare } from 'lucide-react'
import { Badge } from '@/components/ui'
import { useRevealAnimation } from '@/hooks'

const STAKEHOLDERS = [
  {
    id: 'students',
    label: 'Students',
    kicker: 'ROLE.01 // STUDENT LAYER',
    headline: 'Instant clarity across academics, issues, and campus discovery.',
    points: [
      'Submit and track hostel, lab, or facility tickets with live status milestones.',
      'Ask the Campus AI assistant about policies, schedules, and department procedures.',
      'Navigate campus buildings and discover curated hackathons, internships, and grants.',
    ],
    route: '/student/dashboard',
    cta: 'Open Student Portal',
  },
  {
    id: 'faculty',
    label: 'Faculty',
    kicker: 'ROLE.02 // FACULTY LAYER',
    headline: 'Publish academic events and resolve classroom bottlenecks faster.',
    points: [
      'Share research assistantships, workshops, and seminar updates to one central feed.',
      'Escalate lecture-hall AV, lab equipment, or scheduling issues directly to facilities.',
      'Reduce repetitive student inbox queries through indexed campus guidance.',
    ],
    route: '/student/opportunities',
    cta: 'View Opportunities Hub',
  },
  {
    id: 'admin',
    label: 'Administration',
    kicker: 'ROLE.03 // OPERATIONS LAYER',
    headline: 'Triage campus operations with structured intelligence and SLA visibility.',
    points: [
      'Review categorized complaints with automatic duplicate clustering and priority flags.',
      'Monitor resolution velocity and bottleneck categories across departments.',
      'Maintain an auditable record of campus facilities and response turnaround.',
    ],
    route: '/admin/dashboard',
    cta: 'Open Admin Console',
  },
] as const

export function CampusIntroSection() {
  const [activeId, setActiveId] = useState<(typeof STAKEHOLDERS)[number]['id']>('students')
  const sectionRef = useRevealAnimation<HTMLElement>({
    childSelector: '[data-intro-reveal]',
    y: 18,
    stagger: 0.08,
  })

  const current = STAKEHOLDERS.find((item) => item.id === activeId) ?? STAKEHOLDERS[0]

  return (
    <section
      id="ecosystem"
      ref={sectionRef}
      className="border-b border-charcoal bg-ivory"
    >
      <div className="mx-auto grid max-w-7xl border-x border-charcoal lg:grid-cols-12">
        {/* Left Deep Forest Editorial Panel */}
        <div
          data-intro-reveal
          className="flex flex-col justify-between gap-8 border-b border-charcoal bg-forest px-4 py-14 text-ivory sm:px-8 lg:col-span-6 lg:border-r lg:border-b-0 lg:px-12 lg:py-20"
        >
          <div className="space-y-5">
            <Badge variant="lime">02 // THE ECOSYSTEM</Badge>
            <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-ivory sm:text-4xl lg:text-5xl">
              ONE ECOSYSTEM. ENDLESS POSSIBILITIES.
            </h2>
            <p className="max-w-lg text-sm leading-relaxed text-ivory/80 sm:text-base">
              Instead of bolting isolated tools together, CAMPUSX establishes a single operational
              spine linking students, faculty, and university administration in real time.
            </p>
          </div>

          {/* Architectural Split Visual Block */}
          <div className="border border-ivory/25 bg-charcoal/40 p-5">
            <div className="flex items-center justify-between border-b border-ivory/15 pb-2.5 font-mono text-[11px] uppercase tracking-widest text-lime">
              <span>SYNCHRONIZED CAMPUS TRIAD</span>
              <span>3 ROLES · 1 CORE</span>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-2 text-center font-mono text-xs sm:grid-cols-3">
              {STAKEHOLDERS.map((role) => {
                const isSelected = role.id === activeId
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setActiveId(role.id)}
                    className={[
                      'cursor-pointer border px-2 py-3 uppercase tracking-wider transition-colors',
                      isSelected
                        ? 'border-lime bg-lime font-bold text-charcoal'
                        : 'border-ivory/25 bg-transparent text-ivory hover:border-lime',
                    ].join(' ')}
                  >
                    {role.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right Editorial Detail Panel */}
        <div
          data-intro-reveal
          className="flex flex-col justify-between gap-8 bg-white/80 px-4 py-14 sm:px-8 lg:col-span-6 lg:px-12 lg:py-20"
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-charcoal pb-3">
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-forest">
                {current.kicker}
              </span>
              <span className="font-mono text-xs text-charcoal/60">INTERACTIVE VIEW</span>
            </div>

            <h3 className="font-heading text-2xl font-bold leading-snug text-charcoal sm:text-3xl">
              {current.headline}
            </h3>

            <ul className="space-y-4">
              {current.points.map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm leading-relaxed text-charcoal/85">
                  <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-charcoal pt-6">
            <Link
              to={current.route}
              className="inline-flex items-center gap-2 border border-charcoal bg-charcoal px-5 py-3 font-heading text-xs font-semibold uppercase tracking-wider text-lime transition-colors hover:bg-forest hover:text-ivory"
            >
              <span>{current.cta}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <span className="font-mono text-[11px] uppercase tracking-wider text-charcoal/65">
              ROLE-BASED ACCESS VIA SUPABASE
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}


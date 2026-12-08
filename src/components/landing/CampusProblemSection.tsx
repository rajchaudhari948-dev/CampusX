import { AlertOctagon, Clock, Compass, Unplug } from 'lucide-react'
import { Card } from '@/components/ui'
import { useRevealAnimation } from '@/hooks'

const CHALLENGES = [
  {
    index: '01',
    title: 'Disconnected Information.',
    summary:
      'Critical circulars, timetable updates, and department notices live across buried email threads, PDFs, and informal group chats.',
    impact: 'Students miss deadlines before messages ever surface.',
    icon: Unplug,
    offsetClass: '',
  },
  {
    index: '02',
    title: 'Unresolved Complaints.',
    summary:
      'Hostel, lab, and facility tickets vanish into manual registers with no priority triage, duplicate detection, or transparent SLA.',
    impact: 'Repeated issues stall without departmental accountability.',
    icon: AlertOctagon,
    offsetClass: 'md:translate-y-6',
  },
  {
    index: '03',
    title: 'Missed Opportunities.',
    summary:
      'Hackathons, research grants, internships, and technical workshops remain siloed inside single departments or noticeboards.',
    impact: 'High-potential talent never discovers timely openings.',
    icon: Compass,
    offsetClass: '',
  },
  {
    index: '04',
    title: 'Fragmented Campus Experiences.',
    summary:
      'Navigation, student services, and administrative workflows operate as separate islands with zero shared context.',
    impact: 'Everyday campus tasks consume hours of avoidable friction.',
    icon: Clock,
    offsetClass: 'md:translate-y-6',
  },
] as const

export function CampusProblemSection() {
  const sectionRef = useRevealAnimation<HTMLElement>({
    childSelector: '[data-problem-card]',
    y: 22,
    stagger: 0.08,
  })

  return (
    <section
      id="problems"
      ref={sectionRef}
      className="border-b border-charcoal bg-ivory"
    >
      <div className="mx-auto max-w-7xl border-x border-charcoal px-4 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Sticky storytelling left rail on desktop */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 space-y-5">
              <p className="font-mono text-xs font-semibold uppercase tracking-widest text-forest">
                01 // THE DIAGNOSIS
              </p>
              <h2 className="font-heading text-3xl font-bold leading-tight tracking-tight text-charcoal sm:text-4xl lg:text-5xl">
                THE CAMPUS EXPERIENCE IS READY FOR AN UPGRADE.
              </h2>
              <p className="text-sm leading-relaxed text-charcoal/80 sm:text-base">
                Modern universities run cutting-edge research inside decades-old operational
                workflows. CAMPUSX targets the four structural bottlenecks holding campus life back.
              </p>
              <div className="border-l-2 border-forest pl-4 font-mono text-xs uppercase tracking-wider text-charcoal/70">
                4 FRACTURES IDENTIFIED · 1 UNIFIED LAYER REQUIRED
              </div>
            </div>
          </div>

          {/* Asymmetrical 2x2 editorial grid */}
          <div className="grid gap-5 md:grid-cols-2 lg:col-span-7 lg:pb-6">
            {CHALLENGES.map((item) => {
              const Icon = item.icon
              return (
                <Card
                  key={item.index}
                  data-problem-card
                  tone="white"
                  className={[
                    'flex flex-col justify-between gap-6 border-charcoal transition-transform duration-200 hover:-translate-y-0.5 cx-gpu',
                    item.offsetClass,
                  ].join(' ')}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between border-b border-soft-grey pb-3">
                      <span className="bg-charcoal px-2 py-0.5 font-mono text-xs font-bold text-lime">
                        {item.index}
                      </span>
                      <Icon className="h-4 w-4 text-forest" aria-hidden="true" />
                    </div>
                    <h3 className="font-heading text-xl font-bold text-charcoal">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-charcoal/80">{item.summary}</p>
                  </div>

                  <p className="border-t border-soft-grey pt-3 font-mono text-[11px] uppercase tracking-wider text-forest">
                    {item.impact}
                  </p>
                </Card>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}


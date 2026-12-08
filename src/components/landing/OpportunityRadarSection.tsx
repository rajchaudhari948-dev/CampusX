import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight, Calendar, MapPin } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { useRevealAnimation } from '@/hooks'

type RadarCategory = 'all' | 'Hackathons' | 'Internships' | 'Workshops' | 'College Events'

interface SampleOpportunity {
  id: string
  category: Exclude<RadarCategory, 'all'>
  title: string
  org: string
  dateLabel: string
  location: string
  summary: string
}

const SAMPLE_OPPORTUNITIES: SampleOpportunity[] = [
  {
    id: 'opp-1',
    category: 'Hackathons',
    title: 'CampusX Civic AI Buildathon',
    org: 'ACM Student Chapter',
    dateLabel: 'OCT 18 – 19',
    location: 'Innovation Hall B',
    summary: '36-hour campus build sprint focused on student accessibility and smart energy telemetry.',
  },
  {
    id: 'opp-2',
    category: 'Internships',
    title: 'Applied Systems Research Intern',
    org: 'Distributed Computing Lab',
    dateLabel: 'APPLY BY OCT 30',
    location: 'Research Wing · ENG-04',
    summary: 'Paid semester fellowship supporting telemetry pipelines and campus digital twin tooling.',
  },
  {
    id: 'opp-3',
    category: 'Workshops',
    title: 'Production TypeScript & Edge APIs',
    org: 'Systems Engineering Guild',
    dateLabel: 'NOV 04 · 17:00',
    location: 'Seminar Room 202',
    summary: 'Hands-on architectural clinic covering Row-Level Security, server proxies, and bundle budgets.',
  },
  {
    id: 'opp-4',
    category: 'College Events',
    title: 'Annual Interdisciplinary Design Expo',
    org: 'Faculty of Architecture & CS',
    dateLabel: 'NOV 12 · ALL DAY',
    location: 'Central Plaza Pavilion',
    summary: 'Live exhibition of student hardware prototypes, civic maps, and interactive research.',
  },
  {
    id: 'opp-5',
    category: 'Hackathons',
    title: 'Open Campus Data Challenge',
    org: 'Data Science Collective',
    dateLabel: 'NOV 21 – 22',
    location: 'Central Library Commons',
    summary: 'Analyze anonymized transit and facility utilization datasets to propose campus improvements.',
  },
]

const FILTERS: RadarCategory[] = [
  'all',
  'Hackathons',
  'Internships',
  'Workshops',
  'College Events',
]

export function OpportunityRadarSection() {
  const [filter, setFilter] = useState<RadarCategory>('all')
  const trackRef = useRef<HTMLDivElement | null>(null)
  const sectionRef = useRevealAnimation<HTMLElement>({
    childSelector: '[data-radar-reveal]',
    y: 18,
    stagger: 0.08,
  })

  const visibleItems = useMemo(
    () =>
      filter === 'all'
        ? SAMPLE_OPPORTUNITIES
        : SAMPLE_OPPORTUNITIES.filter((item) => item.category === filter),
    [filter],
  )

  const scrollTrack = (direction: 'prev' | 'next') => {
    const track = trackRef.current
    if (!track) return
    const delta = direction === 'next' ? 340 : -340
    track.scrollBy({ left: delta, behavior: 'smooth' })
  }

  return (
    <section
      id="opportunities"
      ref={sectionRef}
      className="border-b border-charcoal bg-ivory"
    >
      <div className="mx-auto max-w-7xl border-x border-charcoal px-4 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div
          data-radar-reveal
          className="flex flex-col gap-5 border-b border-charcoal pb-8 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="space-y-3">
            <Badge variant="lime">05 // OPPORTUNITY RADAR</Badge>
            <h2 className="max-w-3xl font-heading text-3xl font-bold tracking-tight text-charcoal sm:text-4xl lg:text-5xl">
              YOUR NEXT OPPORTUNITY IS CLOSER THAN YOU THINK.
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-charcoal/80 sm:text-base">
              Hackathons, internships, workshops, and college events unified into one searchable
              campus feed.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollTrack('prev')}
              aria-label="Scroll opportunities left"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-charcoal bg-white text-charcoal hover:bg-forest hover:text-ivory"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack('next')}
              aria-label="Scroll opportunities right"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-charcoal bg-white text-charcoal hover:bg-forest hover:text-ivory"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              to="/student/opportunities"
              className="inline-flex items-center gap-1.5 border border-charcoal bg-forest px-4 py-2.5 font-heading text-xs font-semibold uppercase tracking-wider text-ivory hover:bg-charcoal hover:text-lime"
            >
              <span>Full Feed</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div data-radar-reveal className="mt-6 flex flex-wrap gap-2">
          {FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={[
                'cursor-pointer border border-charcoal px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors',
                filter === cat
                  ? 'bg-lime font-semibold text-charcoal'
                  : 'bg-white/80 text-charcoal hover:bg-forest hover:text-ivory',
              ].join(' ')}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        {/* Limited Horizontal Scrolling Track */}
        <div
          ref={trackRef}
          data-radar-reveal
          className="mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4"
        >
          {visibleItems.map((item) => (
            <Card
              key={item.id}
              tone="white"
              className="flex w-[85vw] max-w-[360px] shrink-0 snap-start flex-col justify-between gap-5 border-charcoal transition-transform duration-150 hover:-translate-y-0.5 cx-gpu sm:w-[340px]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-soft-grey pb-3">
                  <Badge variant="forest">{item.category}</Badge>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-charcoal/70">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    {item.dateLabel}
                  </span>
                </div>

                <h3 className="font-heading text-xl font-bold leading-snug text-charcoal">
                  {item.title}
                </h3>
                <p className="font-mono text-xs uppercase tracking-wider text-forest">
                  {item.org}
                </p>
                <p className="text-sm leading-relaxed text-charcoal/80">{item.summary}</p>
              </div>

              <div className="flex items-center justify-between border-t border-soft-grey pt-3 font-mono text-[11px] text-charcoal/75">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-forest" aria-hidden="true" />
                  {item.location}
                </span>
                <Link
                  to="/student/opportunities"
                  className="font-semibold uppercase text-forest underline-offset-4 hover:underline"
                >
                  Details →
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}


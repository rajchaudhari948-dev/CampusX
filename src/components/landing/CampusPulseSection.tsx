import { useEffect, useRef } from 'react'
import { animateCounters } from '@/animations'
import { Badge, Card } from '@/components/ui'
import { useReducedMotion } from '@/hooks'

const ILLUSTRATIVE_METRICS = [
  {
    id: 'm1',
    target: 14800,
    decimals: 0,
    suffix: '+',
    label: 'Connected Student Profiles',
    caption: 'Illustrative university-scale enrollment model',
  },
  {
    id: 'm2',
    target: 94.2,
    decimals: 1,
    suffix: '%',
    label: 'Ticket Routing Accuracy',
    caption: 'Illustrative AI triage benchmark target',
  },
  {
    id: 'm3',
    target: 3.4,
    decimals: 1,
    suffix: 'h',
    label: 'Median Resolution Window',
    caption: 'Illustrative operational SLA objective',
  },
  {
    id: 'm4',
    target: 120,
    decimals: 0,
    suffix: '+',
    label: 'Mapped Campus Zones',
    caption: 'Illustrative spatial directory coverage',
  },
] as const

export function CampusPulseSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    return animateCounters(el, { reducedMotion })
  }, [reducedMotion])

  return (
    <section
      id="pulse"
      ref={sectionRef}
      className="border-b border-charcoal bg-ivory"
    >
      <div className="mx-auto max-w-7xl border-x border-charcoal px-4 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="flex flex-col gap-4 border-b border-charcoal pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="forest">06 // CAMPUS PULSE</Badge>
              <Badge variant="outline">ILLUSTRATIVE DEMO DATA</Badge>
            </div>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-charcoal sm:text-4xl lg:text-5xl">
              SEE YOUR CAMPUS IN A NEW LIGHT.
            </h2>
          </div>

          <p className="max-w-md font-mono text-xs uppercase leading-relaxed tracking-wider text-charcoal/70">
            Figures below represent illustrative target benchmarks for a multi-faculty university
            deployment.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ILLUSTRATIVE_METRICS.map((metric) => (
            <Card key={metric.id} tone="white" className="border-charcoal flex flex-col justify-between gap-5">
              <p className="font-mono text-[11px] uppercase tracking-widest text-forest">
                {metric.label}
              </p>
              <p
                data-counter-target={metric.target}
                data-counter-decimals={metric.decimals}
                data-counter-suffix={metric.suffix}
                className="font-heading text-4xl font-bold tracking-tight text-charcoal sm:text-5xl"
              >
                {metric.target.toFixed(metric.decimals)}
                {metric.suffix}
              </p>
              <p className="border-t border-soft-grey pt-3 text-xs text-charcoal/75">
                {metric.caption}
              </p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}


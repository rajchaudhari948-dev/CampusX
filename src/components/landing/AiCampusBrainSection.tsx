import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, CheckCircle2, Cpu, GitMerge, Layers, Pause, Play, ShieldAlert } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { useReducedMotion, useRevealAnimation } from '@/hooks'

const PIPELINE_STAGES = [
  {
    step: '01',
    label: 'Student complaint submission',
    icon: Layers,
    outputTitle: 'Raw Ticket Captured',
    payload: {
      ticketId: 'SAMPLE-4092',
      submittedBy: 'Hostel Block C Resident',
      text: 'Wi-Fi access point on 3rd floor corridor has been dropping every 10 minutes since yesterday evening.',
    },
    note: 'Structured intake captures building, floor context, and timestamp cleanly.',
  },
  {
    step: '02',
    label: 'AI categorization',
    icon: Cpu,
    outputTitle: 'Domain & Routing Assigned',
    payload: {
      category: 'IT_NETWORK // CAMPUS_WIFI',
      routingQueue: 'Campus Network Operations',
      confidenceLabel: 'Sample classification preview',
    },
    note: 'Gemini classification maps unstructured descriptions to the exact departmental queue.',
  },
  {
    step: '03',
    label: 'Duplicate issue detection',
    icon: GitMerge,
    outputTitle: 'Cluster Match Found',
    payload: {
      relatedTickets: '3 similar reports in Hostel Block C (last 6h)',
      clusterAction: 'Grouped into Incident #NET-18',
      noiseReduction: 'Prevents 4 separate dispatch dispatches',
    },
    note: 'Semantic clustering consolidates overlapping student reports into one root incident.',
  },
  {
    step: '04',
    label: 'Priority identification',
    icon: ShieldAlert,
    outputTitle: 'Severity & SLA Scored',
    payload: {
      priority: 'HIGH // AFFECTS ~60 RESIDENTS',
      suggestedSla: '4-hour response window',
      impactSignal: 'Clustered multi-student disruption',
    },
    note: 'Priority rises automatically when multiple students report the same outage.',
  },
  {
    step: '05',
    label: 'Admin recommendation',
    icon: CheckCircle2,
    outputTitle: 'Actionable Brief Generated',
    payload: {
      recommendation: 'Inspect switch port C3-AP02 and verify PoE power budget on 3rd-floor rack.',
      draftUpdate: 'Notify affected students with estimated inspection window.',
    },
    note: 'Administrators receive a concise remediation brief rather than raw ticket noise.',
  },
] as const

export function AiCampusBrainSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)
  const reducedMotion = useReducedMotion()
  const sectionRef = useRevealAnimation<HTMLElement>({
    childSelector: '[data-brain-reveal]',
    y: 20,
    stagger: 0.08,
  })

  useEffect(() => {
    if (!autoPlay || reducedMotion) return
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % PIPELINE_STAGES.length)
    }, 3200)
    return () => window.clearInterval(timer)
  }, [autoPlay, reducedMotion])

  const activeStage = PIPELINE_STAGES[activeIndex]

  return (
    <section
      id="intelligence"
      ref={sectionRef}
      className="border-b border-charcoal bg-charcoal text-ivory"
    >
      <div className="mx-auto max-w-7xl border-x border-ivory/20 px-4 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div
          data-brain-reveal
          className="flex flex-col gap-4 border-b border-ivory/20 pb-8 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="lime">03 // AI CAMPUS BRAIN</Badge>
              <span className="border border-ivory/30 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-ivory/80">
                ILLUSTRATIVE WORKFLOW PREVIEW
              </span>
            </div>
            <h2 className="max-w-3xl font-heading text-3xl font-bold leading-tight tracking-tight text-ivory sm:text-4xl lg:text-5xl">
              MEET THE INTELLIGENCE BEHIND YOUR CAMPUS.
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAutoPlay((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-2 border border-ivory/30 bg-white/5 px-3.5 py-2 font-mono text-xs uppercase tracking-wider text-ivory hover:border-lime hover:text-lime"
            >
              {autoPlay && !reducedMotion ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause cycle</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Auto cycle</span>
                </>
              )}
            </button>
            <Link
              to="/student/assistant"
              className="inline-flex items-center gap-1.5 border border-lime bg-lime px-4 py-2 font-heading text-xs font-semibold uppercase tracking-wider text-charcoal hover:bg-ivory"
            >
              <span>Open Assistant</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div data-brain-reveal className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Pipeline Steps Rail */}
          <div className="space-y-2.5 lg:col-span-5">
            {PIPELINE_STAGES.map((stage, idx) => {
              const Icon = stage.icon
              const isActive = idx === activeIndex
              return (
                <button
                  key={stage.step}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false)
                    setActiveIndex(idx)
                  }}
                  className={[
                    'flex w-full cursor-pointer items-center justify-between border px-4 py-3.5 text-left transition-colors',
                    isActive
                      ? 'border-lime bg-forest text-ivory'
                      : 'border-ivory/20 bg-white/5 text-ivory/75 hover:border-ivory/50 hover:text-ivory',
                  ].join(' ')}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={[
                        'inline-flex h-6 w-6 items-center justify-center font-mono text-[11px] font-bold',
                        isActive ? 'bg-lime text-charcoal' : 'bg-ivory/15 text-ivory',
                      ].join(' ')}
                    >
                      {stage.step}
                    </span>
                    <span className="font-heading text-sm font-semibold">{stage.label}</span>
                  </span>
                  <Icon
                    className={['h-4 w-4 shrink-0', isActive ? 'text-lime' : 'text-ivory/50'].join(' ')}
                    aria-hidden="true"
                  />
                </button>
              )
            })}
          </div>

          {/* Stage Inspector Output */}
          <Card
            tone="ivory"
            className="flex flex-col justify-between gap-6 border-2 border-lime lg:col-span-7"
          >
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal pb-3">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-forest">
                  STAGE {activeStage.step} // {activeStage.outputTitle}
                </span>
                <span className="bg-charcoal px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-lime">
                  SAMPLE SCENARIO
                </span>
              </div>

              <div className="space-y-3 border border-charcoal bg-white p-4 font-mono text-xs text-charcoal">
                {Object.entries(activeStage.payload).map(([key, val]) => (
                  <div
                    key={key}
                    className="grid gap-1 border-b border-soft-grey pb-2 last:border-b-0 last:pb-0 sm:grid-cols-12"
                  >
                    <span className="font-semibold uppercase text-forest sm:col-span-4">
                      {key}
                    </span>
                    <span className="text-charcoal sm:col-span-8">{val}</span>
                  </div>
                ))}
              </div>

              <p className="text-sm leading-relaxed text-charcoal/85">{activeStage.note}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-charcoal pt-4 font-mono text-[11px] uppercase tracking-wider text-charcoal/70">
              <span>SIMULATED WALKTHROUGH · LIVE GEMINI RUNS VIA SERVER PROXY</span>
              <span>STEP {activeIndex + 1} / {PIPELINE_STAGES.length}</span>
            </div>
          </Card>
        </div>
      </div>
    </section>
  )
}


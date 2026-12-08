import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Clock, MapPin, Navigation } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { useRevealAnimation } from '@/hooks'

interface SamplePin {
  id: string
  code: string
  name: string
  zone: string
  hours: string
  walkTime: string
  accessibility: string
  x: number
  y: number
}

const SAMPLE_PINS: SamplePin[] = [
  {
    id: 'lib',
    code: 'LIB-01',
    name: 'Central Knowledge Library',
    zone: 'Academic Core',
    hours: '07:00 – 23:00',
    walkTime: '3 min from Main Gate',
    accessibility: 'Step-free ramp + elevator access',
    x: 130,
    y: 110,
  },
  {
    id: 'eng',
    code: 'ENG-04',
    name: 'Innovation & AI Labs',
    zone: 'Research Wing',
    hours: '08:00 – 21:00',
    walkTime: '5 min from Library',
    accessibility: 'Ground-floor tactile path',
    x: 315,
    y: 95,
  },
  {
    id: 'adm',
    code: 'ADM-01',
    name: 'Registrar & Student Helpdesk',
    zone: 'Administration Plaza',
    hours: '09:00 – 17:30',
    walkTime: '2 min from Main Gate',
    accessibility: 'Priority counter + ramp',
    x: 225,
    y: 195,
  },
  {
    id: 'hst',
    code: 'HST-02',
    name: 'North Residential Quad',
    zone: 'Student Housing',
    hours: '24/7 Resident Access',
    walkTime: '7 min from Academic Core',
    accessibility: 'Shuttle stop outside Block A',
    x: 105,
    y: 255,
  },
  {
    id: 'med',
    code: 'MED-01',
    name: 'Campus Health & Wellness Bay',
    zone: 'South Service Corridor',
    hours: '24/7 Emergency Triage',
    walkTime: '4 min from Residential Quad',
    accessibility: 'Ambulance bay + wheelchair access',
    x: 345,
    y: 245,
  },
]

export function SmartCampusMapSection() {
  const [selectedId, setSelectedId] = useState<string>(SAMPLE_PINS[0].id)
  const sectionRef = useRevealAnimation<HTMLElement>({
    childSelector: '[data-map-reveal]',
    y: 20,
    stagger: 0.08,
  })

  const selected = SAMPLE_PINS.find((p) => p.id === selectedId) ?? SAMPLE_PINS[0]

  return (
    <section
      id="navigation-preview"
      ref={sectionRef}
      className="border-b border-charcoal bg-ivory"
    >
      <div className="mx-auto max-w-7xl border-x border-charcoal px-4 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div
          data-map-reveal
          className="flex flex-col gap-4 border-b border-charcoal pb-8 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="space-y-3">
            <Badge variant="forest">04 // SMART CAMPUS NAVIGATION</Badge>
            <h2 className="font-heading text-3xl font-bold tracking-tight text-charcoal sm:text-4xl lg:text-5xl">
              FIND YOUR PLACE. FASTER.
            </h2>
            <p className="max-w-2xl text-sm leading-relaxed text-charcoal/80 sm:text-base">
              Preview sample campus zones, walking intervals, and accessibility notes before
              launching the full interactive Leaflet campus directory.
            </p>
          </div>

          <Link
            to="/student/map"
            className="inline-flex shrink-0 items-center gap-2 border border-charcoal bg-lime px-5 py-3 font-heading text-xs font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-forest hover:text-ivory"
          >
            <span>Open Full Campus Map</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div data-map-reveal className="mt-10 grid gap-6 lg:grid-cols-12">
          {/* Interactive Architectural Map Preview */}
          <div className="border-2 border-charcoal bg-forest p-4 text-ivory lg:col-span-8 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory/20 pb-3 font-mono text-[11px] uppercase tracking-widest">
              <span className="text-lime">SCHEMATIC PREVIEW // SAMPLE CAMPUS NODES</span>
              <span className="text-ivory/75">SELECT A PIN TO INSPECT</span>
            </div>

            <div className="relative mt-4 overflow-hidden border border-ivory/20 bg-charcoal/45">
              <svg
                viewBox="0 0 460 320"
                role="img"
                aria-label="Interactive preview map of sample campus buildings"
                className="h-auto w-full"
              >
                {/* Topographic / block grid */}
                <g stroke="#F4F0E8" strokeOpacity="0.1" strokeWidth="1">
                  <line x1="0" y1="80" x2="460" y2="80" />
                  <line x1="0" y1="160" x2="460" y2="160" />
                  <line x1="0" y1="240" x2="460" y2="240" />
                  <line x1="115" y1="0" x2="115" y2="320" />
                  <line x1="230" y1="0" x2="230" y2="320" />
                  <line x1="345" y1="0" x2="345" y2="320" />
                </g>

                {/* Campus walkways */}
                <path
                  d="M70 110 L355 95 M130 110 L225 195 L345 245 M105 255 L225 195"
                  fill="none"
                  stroke="#D9D9D2"
                  strokeOpacity="0.45"
                  strokeWidth="3"
                  strokeDasharray="6 5"
                />

                {/* Building footprints */}
                <rect x="85" y="75" width="90" height="65" fill="#173B32" stroke="#F4F0E8" strokeOpacity="0.5" />
                <rect x="270" y="60" width="95" height="65" fill="#173B32" stroke="#F4F0E8" strokeOpacity="0.5" />
                <rect x="180" y="165" width="90" height="58" fill="#173B32" stroke="#F4F0E8" strokeOpacity="0.5" />
                <rect x="65" y="225" width="85" height="58" fill="#173B32" stroke="#F4F0E8" strokeOpacity="0.5" />
                <rect x="300" y="215" width="92" height="58" fill="#173B32" stroke="#F4F0E8" strokeOpacity="0.5" />

                {/* Interactive Location Pins */}
                {SAMPLE_PINS.map((pin) => {
                  const isSelected = pin.id === selected.id
                  return (
                    <g
                      key={pin.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Inspect ${pin.name}`}
                      onClick={() => setSelectedId(pin.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          setSelectedId(pin.id)
                        }
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      {isSelected ? (
                        <circle
                          cx={pin.x}
                          cy={pin.y}
                          r="18"
                          fill="#D7FF64"
                          fillOpacity="0.24"
                        />
                      ) : null}
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={isSelected ? 10 : 8}
                        fill={isSelected ? '#D7FF64' : '#F4F0E8'}
                        stroke="#171916"
                        strokeWidth="2.5"
                      />
                      <text
                        x={pin.x}
                        y={pin.y - 14}
                        textAnchor="middle"
                        fill={isSelected ? '#D7FF64' : '#F4F0E8'}
                        fontSize="10"
                        fontFamily="monospace"
                        fontWeight="700"
                      >
                        {pin.code}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>

          {/* Location Inspector & Selector List */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-4">
            <Card tone="white" className="border-2 border-charcoal space-y-4">
              <div className="flex items-center justify-between border-b border-charcoal pb-3">
                <Badge variant="lime">{selected.code}</Badge>
                <span className="font-mono text-[11px] uppercase text-forest">
                  {selected.zone}
                </span>
              </div>

              <h3 className="font-heading text-xl font-bold text-charcoal">{selected.name}</h3>

              <div className="space-y-2.5 text-xs text-charcoal/85">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <span>Hours: {selected.hours}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Navigation className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <span>{selected.walkTime}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
                  <span>{selected.accessibility}</span>
                </div>
              </div>
            </Card>

            <div className="space-y-2">
              {SAMPLE_PINS.map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => setSelectedId(pin.id)}
                  className={[
                    'flex w-full cursor-pointer items-center justify-between border px-3.5 py-2.5 text-left text-xs transition-colors',
                    pin.id === selected.id
                      ? 'border-charcoal bg-forest font-semibold text-ivory'
                      : 'border-charcoal bg-white/80 text-charcoal hover:bg-soft-grey/50',
                  ].join(' ')}
                >
                  <span className="font-heading">{pin.name}</span>
                  <span className="font-mono text-[11px] opacity-80">{pin.code}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}


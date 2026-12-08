import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, Compass, Cpu, Layers } from 'lucide-react'
import { animateHeroEntrance, animateSubtleParallax } from '@/animations'
import { Badge } from '@/components/ui'
import { useMediaQuery, useReducedMotion } from '@/hooks'

export function HeroSection() {
  const sectionRef = useRef<HTMLElement | null>(null)
  const artRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useReducedMotion()
  const isMobile = useMediaQuery('(max-width: 767px)')

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    return animateHeroEntrance(el, { reducedMotion, isMobile })
  }, [reducedMotion, isMobile])

  useEffect(() => {
    const art = artRef.current
    if (!art) return
    return animateSubtleParallax(art, { reducedMotion, isMobile, yOffset: -28 })
  }, [reducedMotion, isMobile])

  const handleExploreClick = () => {
    const target = document.querySelector('#problems')
    target?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
  }

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative overflow-x-clip border-b border-charcoal bg-ivory cx-grid-hairline"
    >
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-7xl flex-col justify-between border-x border-charcoal bg-ivory/95 px-4 py-10 sm:px-8 lg:px-12 lg:py-14">
        {/* Top editorial telemetry bar */}
        <div
          data-hero-line
          className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal pb-4"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="lime">SMART CAMPUS ECOSYSTEM</Badge>
            <span className="font-mono text-xs uppercase tracking-widest text-charcoal/70">
              EDITION // 2026
            </span>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-widest text-forest">
            STUDENTS · FACULTY · ADMINISTRATION
          </span>
        </div>

        {/* Main Hero Grid */}
        <div className="my-auto grid gap-10 py-10 lg:grid-cols-12 lg:items-center lg:gap-8">
          <div className="space-y-7 lg:col-span-7">
            <h1 className="font-heading text-5xl font-bold leading-[0.95] tracking-tight text-charcoal sm:text-6xl xl:text-[5.25rem]">
              <span data-hero-line className="block">
                YOUR CAMPUS.
              </span>
              <span data-hero-line className="block text-forest">
                YOUR WORLD.
              </span>
              <span data-hero-line className="inline-block bg-lime px-2.5 py-0.5 text-charcoal">
                REIMAGINED.
              </span>
            </h1>

            <p
              data-hero-line
              className="max-w-xl text-base leading-relaxed text-charcoal/80 sm:text-lg"
            >
              An intelligent ecosystem connecting students, opportunities and campus experiences.
            </p>

            <div data-hero-line className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleExploreClick}
                className="inline-flex cursor-pointer items-center gap-2.5 border border-charcoal bg-forest px-6 py-3.5 font-heading text-sm font-semibold uppercase tracking-wider text-ivory transition-colors hover:bg-charcoal hover:text-lime"
              >
                <span>Explore CampusX</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>

              <Link
                to="/student/dashboard"
                className="inline-flex items-center gap-2.5 border border-charcoal bg-lime px-6 py-3.5 font-heading text-sm font-semibold uppercase tracking-wider text-charcoal transition-colors hover:bg-forest hover:text-ivory"
              >
                <span>Experience the Platform</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Custom Architectural Campus Composition */}
          <div ref={artRef} className="relative lg:col-span-5">
            <div
              data-hero-float
              className="relative border-2 border-charcoal bg-forest p-5 text-ivory sm:p-6"
            >
              <div className="flex items-center justify-between border-b border-ivory/20 pb-3 font-mono text-[11px] uppercase tracking-widest">
                <span className="text-lime">FIG.01 // CAMPUS TOPOLOGY</span>
                <span className="text-ivory/70">GRID_SYNC</span>
              </div>

              {/* Architectural SVG Composition */}
              <svg
                viewBox="0 0 420 320"
                role="img"
                aria-label="Architectural illustration of connected campus infrastructure nodes"
                className="mt-4 h-auto w-full border border-ivory/20 bg-charcoal/35"
              >
                {/* Hairline coordinate grid */}
                <g stroke="#F4F0E8" strokeOpacity="0.12" strokeWidth="1">
                  <line x1="0" y1="80" x2="420" y2="80" />
                  <line x1="0" y1="160" x2="420" y2="160" />
                  <line x1="0" y1="240" x2="420" y2="240" />
                  <line x1="105" y1="0" x2="105" y2="320" />
                  <line x1="210" y1="0" x2="210" y2="320" />
                  <line x1="315" y1="0" x2="315" y2="320" />
                </g>

                {/* Architectural Elevation Blocks */}
                <rect x="34" y="138" width="96" height="128" fill="#173B32" stroke="#F4F0E8" strokeWidth="2" />
                <rect x="148" y="64" width="124" height="202" fill="#F4F0E8" stroke="#171916" strokeWidth="2" />
                <rect x="290" y="108" width="96" height="158" fill="#173B32" stroke="#D7FF64" strokeWidth="2" />

                {/* Brutalist Roofline & Structural Slabs */}
                <rect x="164" y="84" width="92" height="22" fill="#173B32" />
                <rect x="164" y="122" width="40" height="44" fill="#D7FF64" stroke="#171916" strokeWidth="1.5" />
                <rect x="216" y="122" width="40" height="44" fill="#D9D9D2" stroke="#171916" strokeWidth="1.5" />
                <rect x="164" y="182" width="92" height="62" fill="#171916" />

                {/* Connecting Signal Vectors */}
                <path
                  d="M82 138 L82 42 L210 42 L210 64 M272 146 L338 146 L338 108"
                  fill="none"
                  stroke="#D7FF64"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />

                {/* Active Nodes */}
                <circle cx="82" cy="42" r="6" fill="#D7FF64" stroke="#171916" strokeWidth="2" />
                <circle cx="210" cy="42" r="6" fill="#F4F0E8" stroke="#171916" strokeWidth="2" />
                <circle cx="338" cy="108" r="6" fill="#D7FF64" stroke="#171916" strokeWidth="2" />

                {/* Baseline */}
                <line x1="20" y1="266" x2="400" y2="266" stroke="#D7FF64" strokeWidth="2" />
              </svg>

              {/* Floating modular callouts */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="border border-ivory/25 bg-charcoal/55 p-2.5 cx-float">
                  <Cpu className="h-4 w-4 text-lime" aria-hidden="true" />
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-ivory">
                    AI Triage
                  </p>
                </div>
                <div className="border border-ivory/25 bg-charcoal/55 p-2.5">
                  <Compass className="h-4 w-4 text-lime" aria-hidden="true" />
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-ivory">
                    Spatial Map
                  </p>
                </div>
                <div className="border border-ivory/25 bg-charcoal/55 p-2.5 cx-float">
                  <Layers className="h-4 w-4 text-lime" aria-hidden="true" />
                  <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-ivory">
                    Unified Ops
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div
          data-hero-line
          className="flex items-center justify-between border-t border-charcoal pt-4 font-mono text-xs uppercase tracking-widest text-charcoal/75"
        >
          <button
            type="button"
            onClick={handleExploreClick}
            className="inline-flex cursor-pointer items-center gap-2 hover:text-forest"
          >
            <ArrowDown className="h-3.5 w-3.5 cx-scroll-cue" aria-hidden="true" />
            <span>Scroll to explore</span>
          </button>
          <span className="hidden sm:inline">01 / CHALLENGE → 07 / PULSE</span>
        </div>
      </div>
    </section>
  )
}


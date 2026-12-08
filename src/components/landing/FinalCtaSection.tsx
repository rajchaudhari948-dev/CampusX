import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Badge } from '@/components/ui'
import { useRevealAnimation } from '@/hooks'

export function FinalCtaSection() {
  const sectionRef = useRevealAnimation<HTMLElement>({
    y: 20,
    duration: 0.5,
  })

  return (
    <section
      id="cta"
      ref={sectionRef}
      className="bg-forest text-ivory"
    >
      <div className="mx-auto max-w-7xl border-x border-charcoal px-4 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="space-y-5 lg:col-span-8">
            <Badge variant="lime">07 // NEXT CHAPTER</Badge>
            <h2 className="font-heading text-4xl font-bold leading-[1.02] tracking-tight text-ivory sm:text-5xl lg:text-6xl">
              THE FUTURE OF CAMPUS STARTS HERE.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-ivory/80 sm:text-base">
              Join students, faculty, and campus administrators building faster, clearer, and more
              connected university operations.
            </p>
          </div>

          <div className="flex flex-col gap-3 lg:col-span-4">
            <Link
              to="/register"
              className="flex items-center justify-between border border-charcoal bg-lime px-6 py-4 font-heading text-sm font-bold uppercase tracking-wider text-charcoal transition-colors hover:bg-ivory"
            >
              <span>Enter CampusX</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/login"
              className="flex items-center justify-between border border-ivory/35 bg-transparent px-6 py-3.5 font-mono text-xs uppercase tracking-widest text-ivory transition-colors hover:border-lime hover:text-lime"
            >
              <span>Student Login</span>
              <span>/login</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}


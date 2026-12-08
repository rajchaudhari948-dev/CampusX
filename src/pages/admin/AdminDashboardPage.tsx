import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  BarChart3,
  CalendarPlus,
  FileWarning,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Badge, Card, EmptyState, LoadingState, SectionHeader } from '@/components/ui'
import { useAuth } from '@/hooks'
import { analyticsService } from '@/services'
import type { AdminAnalyticsSummary } from '@/types'

export default function AdminDashboardPage() {
  const { user, isConfigured } = useAuth()
  const [summary, setSummary] = useState<AdminAnalyticsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const result = await analyticsService.getAdminSummary()
        if (!cancelled) {
          setSummary(result)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load admin summary.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="01 // ADMIN OVERVIEW"
        title={user ? `Operations Console — ${user.fullName}` : 'Operations Dashboard'}
        description="Live institutional overview across registered students, complaint queues, and resolution metrics."
        action={
          <Badge variant={isConfigured ? 'lime' : 'outline'}>
            {isConfigured ? 'LIVE SUPABASE' : 'AWAITING ENV'}
          </Badge>
        }
      />

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/40 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      {loading ? (
        <LoadingState label="Aggregating live campus telemetry..." />
      ) : summary ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card tone="forest">
            <p className="font-mono text-xs uppercase tracking-wider text-lime">
              Total Students
            </p>
            <p className="mt-3 font-heading text-4xl font-bold text-ivory">
              {summary.totalStudents}
            </p>
            <p className="mt-2 font-mono text-[11px] text-ivory/75">REGISTERED PROFILES</p>
          </Card>

          <Card tone="white">
            <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
              Total Complaints
            </p>
            <p className="mt-3 font-heading text-4xl font-bold text-charcoal">
              {summary.totalComplaints}
            </p>
            <p className="mt-2 font-mono text-[11px] text-charcoal/65">ALL TIME</p>
          </Card>

          <Card tone="white">
            <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
              Pending Complaints
            </p>
            <p className="mt-3 font-heading text-4xl font-bold text-charcoal">
              {summary.openComplaints}
            </p>
            <p className="mt-2 font-mono text-[11px] text-forest">OPEN / IN REVIEW / ESCALATED</p>
          </Card>

          <Card tone="white">
            <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
              Resolved Complaints
            </p>
            <p className="mt-3 font-heading text-4xl font-bold text-forest">
              {summary.resolvedComplaints}
            </p>
            <p className="mt-2 font-mono text-[11px] text-charcoal/65">
              {summary.avgResolutionHours !== null
                ? `AVG ${summary.avgResolutionHours}H RESOLUTION`
                : 'COMPLETED TICKETS'}
            </p>
          </Card>
        </div>
      ) : null}

      {!loading && summary && summary.totalComplaints === 0 && summary.totalStudents === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          code="DATABASE_EMPTY"
          title="No live operational records yet"
          description="Live student and complaint counts will update automatically as students register and submit tickets in Supabase."
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {[
          {
            title: 'Complaint Management',
            route: '/admin/complaints',
            desc: 'Filter by category and priority, inspect attachments, and update ticket statuses.',
            icon: FileWarning,
          },
          {
            title: 'AI Campus Insights',
            route: '/admin/analytics',
            desc: 'Review common categories, repeated hotspots, priority breakdown, and action items.',
            icon: BarChart3,
          },
          {
            title: 'Student Management',
            route: '/admin/students',
            desc: 'Search registered students and filter cohorts by academic department.',
            icon: Users,
          },
          {
            title: 'Event & Opportunity Management',
            route: '/admin/events',
            desc: 'Create, edit, publish, and remove hackathons, workshops, and campus events.',
            icon: CalendarPlus,
          },
        ].map((card) => {
          const Icon = card.icon
          return (
            <Link key={card.route} to={card.route} className="group block">
              <Card
                tone="white"
                className="flex h-full items-start justify-between gap-4 transition-transform duration-150 group-hover:-translate-y-0.5 cx-gpu"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 font-mono text-xs text-forest">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{card.route}</span>
                  </div>
                  <h2 className="font-heading text-lg font-bold text-charcoal">{card.title}</h2>
                  <p className="text-sm text-charcoal/75">{card.desc}</p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-charcoal" aria-hidden="true" />
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

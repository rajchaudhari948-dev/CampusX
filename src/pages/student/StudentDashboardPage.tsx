import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Bell,
  Bot,
  Compass,
  FileWarning,
  MapPin,
  UserCog,
} from 'lucide-react'
import { Badge, Card, EmptyState, LoadingState, SectionHeader } from '@/components/ui'
import { useAuth } from '@/hooks'
import { complaintsService, opportunitiesService } from '@/services'
import type { Complaint, Opportunity } from '@/types'

export default function StudentDashboardPage() {
  const { user } = useAuth()
  const [recentComplaints, setRecentComplaints] = useState<Complaint[]>([])
  const [recentOpportunities, setRecentOpportunities] = useState<Opportunity[]>([])
  const [counts, setCounts] = useState({ active: 0, resolved: 0, totalOpportunities: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const userId = user?.id

  useEffect(() => {
    let cancelled = false

    async function loadSummary() {
      try {
        const [complaintCounts, complaintPage, opportunityPage] = await Promise.all([
          complaintsService.getStudentComplaintCounts(userId),
          complaintsService.listStudentComplaints({ studentId: userId, page: 1, pageSize: 3 }),
          opportunitiesService.listOpportunities({ page: 1, pageSize: 3 }),
        ])
        if (!cancelled) {
          setCounts({
            active: complaintCounts.active,
            resolved: complaintCounts.resolved,
            totalOpportunities: opportunityPage.totalCount,
          })
          setRecentComplaints(complaintPage.items)
          setRecentOpportunities(opportunityPage.items)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard summary.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadSummary()
    return () => {
      cancelled = true
    }
  }, [userId])

  const notifications = useMemo(() => {
    const items: Array<{ id: string; tag: string; title: string; timestamp: string; to: string }> =
      []
    for (const c of recentComplaints) {
      items.push({
        id: `c-${c.id}`,
        tag: `TICKET // ${c.status.replace('_', ' ').toUpperCase()}`,
        title: c.title,
        timestamp: c.updatedAt,
        to: '/student/complaints',
      })
    }
    for (const opp of recentOpportunities) {
      items.push({
        id: `o-${opp.id}`,
        tag: `OPPORTUNITY // ${opp.category.replace('_', ' ').toUpperCase()}`,
        title: opp.title,
        timestamp: opp.createdAt,
        to: '/student/opportunities',
      })
    }
    return items.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)).slice(0, 5)
  }, [recentComplaints, recentOpportunities])

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="01 // STUDENT OVERVIEW"
        title={user ? `Welcome back, ${user.fullName}` : 'Student Workspace'}
        description="Live summary of your campus tickets, profile identity, notifications, and quick tools."
        action={
          <Link
            to="/student/profile"
            className="inline-flex items-center gap-2 border border-charcoal bg-lime px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-charcoal hover:bg-forest hover:text-ivory"
          >
            <UserCog className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Edit Profile</span>
          </Link>
        }
      />

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/40 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-12">
        <Card tone="forest" className="flex flex-col justify-between gap-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-ivory/20 pb-3">
            <span className="font-mono text-xs uppercase tracking-widest text-lime">
              STUDENT IDENTITY
            </span>
            <Badge variant="lime">{user?.studentId || 'ID UNSET'}</Badge>
          </div>
          <div className="space-y-1">
            <h2 className="font-heading text-xl font-bold text-ivory">
              {user?.fullName ?? 'Student'}
            </h2>
            <p className="font-mono text-xs text-ivory/80">{user?.email}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-ivory/20 pt-3 font-mono text-xs">
            <div>
              <p className="text-[10px] uppercase text-ivory/60">Department</p>
              <p className="mt-0.5 text-ivory">{user?.department || 'Not specified'}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase text-ivory/60">Year of Study</p>
              <p className="mt-0.5 text-ivory">{user?.yearOfStudy || 'Not specified'}</p>
            </div>
          </div>
        </Card>

        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
          {loading ? (
            <div className="sm:col-span-3">
              <LoadingState label="Loading campus activity summary..." />
            </div>
          ) : (
            <>
              <Card tone="white" className="flex flex-col justify-between">
                <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
                  Active Tickets
                </p>
                <p className="mt-4 font-heading text-4xl font-bold text-charcoal">
                  {counts.active}
                </p>
                <p className="mt-2 font-mono text-[11px] text-forest">AWAITING RESOLUTION</p>
              </Card>
              <Card tone="white" className="flex flex-col justify-between">
                <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
                  Resolved Tickets
                </p>
                <p className="mt-4 font-heading text-4xl font-bold text-forest">
                  {counts.resolved}
                </p>
                <p className="mt-2 font-mono text-[11px] text-charcoal/65">CLOSED IN SUPABASE</p>
              </Card>
              <Card tone="white" className="flex flex-col justify-between">
                <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
                  Published Feed
                </p>
                <p className="mt-4 font-heading text-4xl font-bold text-charcoal">
                  {counts.totalOpportunities}
                </p>
                <p className="mt-2 font-mono text-[11px] text-charcoal/65">LIVE OPPORTUNITIES</p>
              </Card>
            </>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <p className="font-mono text-xs uppercase tracking-widest text-forest">QUICK ACTIONS</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Submit Complaint', to: '/student/complaints', icon: FileWarning },
            { label: 'Ask AI Assistant', to: '/student/assistant', icon: Bot },
            { label: 'Navigate Campus', to: '/student/map', icon: MapPin },
            { label: 'Explore Opportunities', to: '/student/opportunities', icon: Compass },
          ].map((act) => {
            const Icon = act.icon
            return (
              <Link
                key={act.to}
                to={act.to}
                className="flex items-center justify-between border border-charcoal bg-white/80 px-4 py-3.5 font-heading text-sm font-semibold text-charcoal transition-colors hover:bg-forest hover:text-ivory"
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{act.label}</span>
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            )
          })}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-mono text-xs uppercase tracking-widest text-forest">
            RECENT NOTIFICATIONS &amp; UPDATES
          </p>
          <span className="font-mono text-[11px] text-charcoal/65">
            DERIVED FROM LIVE RECORDS
          </span>
        </div>

        {loading ? (
          <LoadingState label="Checking recent notifications..." />
        ) : notifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            code="ALL_CAUGHT_UP"
            title="No recent notifications"
            description="Notifications appear here automatically when your submitted complaints change status or new opportunities are published."
          />
        ) : (
          <div className="divide-y divide-charcoal border border-charcoal bg-white/80">
            {notifications.map((note) => (
              <Link
                key={note.id}
                to={note.to}
                className="flex flex-col gap-2 px-5 py-4 transition-colors hover:bg-ivory sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-forest">
                    {note.tag}
                  </span>
                  <p className="font-heading text-sm font-bold text-charcoal">{note.title}</p>
                </div>
                <span className="font-mono text-xs text-charcoal/65">
                  {new Date(note.timestamp).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

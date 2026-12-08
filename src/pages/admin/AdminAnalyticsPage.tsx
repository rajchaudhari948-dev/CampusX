import { useEffect, useState } from 'react'
import { AlertTriangle, BarChart3, CheckCircle2, Cpu, Layers, TrendingUp } from 'lucide-react'
import { Badge, Button, Card, EmptyState, LoadingState, SectionHeader } from '@/components/ui'
import {
  checkAiEndpointHealth,
  type AiHealthCheckResult,
  type AiHealthStatus,
} from '@/integrations/gemini'
import { aiCampusService, analyticsService } from '@/services'
import type { AdminAiInsightsReport, AdminAnalyticsSummary } from '@/types'

export default function AdminAnalyticsPage() {
  const [summary, setSummary] = useState<AdminAnalyticsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [aiStatus, setAiStatus] = useState<AiHealthStatus>('checking')
  const [aiStatusMsg, setAiStatusMsg] = useState('')
  const [aiReport, setAiReport] = useState<AdminAiInsightsReport | null>(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const aiController = new AbortController()

    async function load() {
      try {
        const result = await analyticsService.getAdminSummary()
        if (!cancelled) {
          setSummary(result)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load analytics.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    void checkAiEndpointHealth(aiController.signal)
      .then((res: AiHealthCheckResult) => {
        if (!aiController.signal.aborted) {
          setAiStatus(res.status)
          setAiStatusMsg(res.message)
        }
      })
      .catch(() => {
        if (!aiController.signal.aborted) {
          setAiStatus('unavailable')
          setAiStatusMsg('Unable to check AI Edge Function status.')
        }
      })

    return () => {
      cancelled = true
      aiController.abort()
    }
  }, [])

  const handleGenerateAiInsights = async () => {
    setAiLoading(true)
    setAiError(null)
    try {
      const report = await aiCampusService.generateAdminInsights()
      setAiReport(report)
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate AI insights.')
    } finally {
      setAiLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="03 // ADMIN AI INSIGHTS"
        title="Operational Intelligence & Patterns"
        description="Database-derived statistics clearly separated from on-demand Gemini AI administrative recommendations."
        action={<Badge variant="lime">LIVE DB + AI SYNTHESIS</Badge>}
      />

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/40 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      {loading ? (
        <LoadingState label="Computing database-derived campus analytics..." />
      ) : !summary || summary.totalComplaints === 0 ? (
        <EmptyState
          icon={BarChart3}
          code="NO_INSIGHTS_DATA"
          title="No complaint records available for pattern analysis"
          description="Category distributions, department queues, resolution trends, and Gemini AI insights will populate once complaints exist in Supabase."
        />
      ) : (
        <div className="space-y-8">
          {/* SECTION 1: DATABASE-DERIVED STATISTICS */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal pb-2">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-forest">
                PART 1 // DATABASE-DERIVED OPERATIONAL METRICS
              </span>
              <Badge variant="outline">COMPUTED FROM SUPABASE RECORDS</Badge>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card tone="white">
                <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
                  Total Complaints
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-charcoal">
                  {summary.totalComplaints}
                </p>
              </Card>
              <Card tone="white">
                <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
                  High / Urgent Open
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-charcoal">
                  {summary.highPriorityOpenCount}
                </p>
              </Card>
              <Card tone="white">
                <p className="font-mono text-xs uppercase tracking-wider text-charcoal/65">
                  Resolved Rate
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-forest">
                  {Math.round((summary.resolvedComplaints / summary.totalComplaints) * 100)}%
                </p>
              </Card>
              <Card tone="forest">
                <p className="font-mono text-xs uppercase tracking-wider text-lime">
                  Avg Resolution Time
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-ivory">
                  {summary.avgResolutionHours !== null ? `${summary.avgResolutionHours}h` : '—'}
                </p>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Most Reported Campus Problems */}
              <Card tone="white" className="space-y-5 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-charcoal pb-3">
                  <h2 className="font-heading text-lg font-bold text-charcoal">
                    Most Reported Categories
                  </h2>
                  <span className="font-mono text-xs text-charcoal/70">
                    TOTAL: {summary.totalComplaints}
                  </span>
                </div>

                <div className="space-y-4">
                  {summary.categoryBreakdown.map((item) => {
                    const pct =
                      summary.totalComplaints > 0
                        ? Math.round((item.count / summary.totalComplaints) * 100)
                        : 0
                    return (
                      <div key={item.category} className="space-y-1.5">
                        <div className="flex items-center justify-between font-mono text-xs uppercase text-charcoal">
                          <span>{item.category.replace('_', ' ')}</span>
                          <span>
                            {item.resolvedCount}/{item.count} RESOLVED ({pct}%)
                          </span>
                        </div>
                        <div className="h-3 w-full border border-charcoal bg-ivory">
                          <div className="h-full bg-forest" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>

              {/* Department-wise Distribution */}
              <Card tone="white" className="space-y-5 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-charcoal pb-3">
                  <h2 className="font-heading text-lg font-bold text-charcoal">
                    Department-Wise Distribution
                  </h2>
                  <Badge variant="outline">{summary.departmentBreakdown.length} QUEUES</Badge>
                </div>

                <div className="space-y-3">
                  {summary.departmentBreakdown.map((dept) => {
                    const pct =
                      summary.totalComplaints > 0
                        ? Math.round((dept.count / summary.totalComplaints) * 100)
                        : 0
                    return (
                      <div key={dept.department} className="space-y-1">
                        <div className="flex items-center justify-between font-mono text-xs text-charcoal">
                          <span className="font-semibold">{dept.department}</span>
                          <span>
                            {dept.resolvedCount}/{dept.count} RESOLVED ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full border border-charcoal bg-ivory">
                          <div className="h-full bg-lime" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Priority Distribution */}
              <Card tone="white" className="space-y-5 lg:col-span-5">
                <div className="flex items-center justify-between border-b border-charcoal pb-3">
                  <h2 className="font-heading text-lg font-bold text-charcoal">
                    Priority Distribution
                  </h2>
                  <Badge variant="outline">4 TIERS</Badge>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {summary.priorityBreakdown.map((tier) => (
                    <div
                      key={tier.priority}
                      className={[
                        'border border-charcoal p-4',
                        tier.priority === 'urgent' ? 'bg-lime' : 'bg-ivory',
                      ].join(' ')}
                    >
                      <p className="font-mono text-[11px] uppercase tracking-wider text-charcoal/75">
                        {tier.priority}
                      </p>
                      <p className="mt-2 font-heading text-3xl font-bold text-charcoal">
                        {tier.count}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Complaint Resolution Trends */}
              <Card tone="white" className="space-y-4 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-charcoal pb-3">
                  <div className="flex items-center gap-2 font-heading text-lg font-bold text-charcoal">
                    <TrendingUp className="h-4 w-4 text-forest" aria-hidden="true" />
                    <h2>Complaint Resolution Trends</h2>
                  </div>
                  <Badge variant="neutral">ROLLING WINDOWS</Badge>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {summary.resolutionTrends.map((tr) => (
                    <div key={tr.period} className="border border-charcoal bg-ivory p-4 space-y-2">
                      <p className="font-mono text-[11px] uppercase tracking-wider text-forest">
                        {tr.period}
                      </p>
                      <p className="font-heading text-2xl font-bold text-charcoal">
                        {tr.submitted} <span className="text-xs font-normal">SUBMITTED</span>
                      </p>
                      <p className="font-mono text-xs text-charcoal/80">
                        {tr.resolved} RESOLVED
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              {/* Location-Based Clusters & Repeated Infrastructure Problems */}
              <Card tone="white" className="space-y-4 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-charcoal pb-3">
                  <div className="flex items-center gap-2 font-heading text-lg font-bold text-charcoal">
                    <Layers className="h-4 w-4 text-forest" aria-hidden="true" />
                    <h2>Location Clusters &amp; Repeated Problems</h2>
                  </div>
                  <Badge variant="neutral">{summary.repeatedProblems.length} CLUSTERS</Badge>
                </div>

                {summary.repeatedProblems.length === 0 ? (
                  <p className="text-sm text-charcoal/75">
                    No repeated location + category clusters detected yet (2+ overlapping reports
                    required).
                  </p>
                ) : (
                  <div className="space-y-3">
                    {summary.repeatedProblems.map((cluster) => (
                      <div
                        key={cluster.key}
                        className="border border-charcoal bg-ivory p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold uppercase text-forest">
                            {cluster.category.replace('_', ' ')} · {cluster.locationLabel}
                          </span>
                          <Badge variant="lime">{cluster.occurrences} REPORTS</Badge>
                        </div>
                        <p className="text-xs text-charcoal/80">
                          Examples: {cluster.sampleTitles.join(' / ')}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              {/* Queue-Derived Administrative Actions */}
              <Card tone="white" className="space-y-4 lg:col-span-6">
                <div className="flex items-center justify-between border-b border-charcoal pb-3">
                  <div className="flex items-center gap-2 font-heading text-lg font-bold text-charcoal">
                    <AlertTriangle className="h-4 w-4 text-forest" aria-hidden="true" />
                    <h2>Queue-Derived Action Flags</h2>
                  </div>
                  <Badge variant="outline">RULE-BASED</Badge>
                </div>

                {summary.suggestedActions.length === 0 ? (
                  <div className="flex items-center gap-2 text-sm text-charcoal/80">
                    <CheckCircle2 className="h-4 w-4 text-forest" aria-hidden="true" />
                    <span>All submitted tickets are resolved. No pending escalations.</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {summary.suggestedActions.map((act) => (
                      <div key={act.id} className="border border-charcoal bg-ivory p-3.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading text-sm font-bold text-charcoal">
                            {act.title}
                          </span>
                          <Badge variant={act.severity === 'urgent' ? 'lime' : 'forest'}>
                            {act.severity}
                          </Badge>
                        </div>
                        <p className="text-xs text-charcoal/80">{act.rationale}</p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </div>

          {/* SECTION 2: GEMINI AI EXECUTIVE SYNTHESIS */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal pb-2">
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-forest">
                PART 2 // GEMINI AI RECOMMENDATIONS
              </span>
              <Badge variant={aiStatus === 'ready' ? 'lime' : 'outline'}>
                {aiStatus === 'ready'
                  ? 'GEMINI EDGE READY'
                  : aiStatus === 'checking'
                    ? 'CHECKING...'
                    : 'AI ENDPOINT OFFLINE'}
              </Badge>
            </div>

            <Card tone="forest" className="space-y-5 border-2 border-charcoal">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-heading text-xl font-bold text-ivory">
                    <Cpu className="h-5 w-5 text-lime" aria-hidden="true" />
                    <h2>Gemini Executive Insights Synthesis</h2>
                  </div>
                  <p className="text-xs text-ivory/80">
                    Generates structured themes, infrastructure alerts, and action plans from live
                    complaints via the admin-only Edge Function.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="accent"
                  size="md"
                  disabled={aiLoading || aiStatus !== 'ready'}
                  onClick={() => void handleGenerateAiInsights()}
                >
                  {aiLoading ? 'Synthesizing...' : 'Generate AI Insights'}
                </Button>
              </div>

              {aiStatus !== 'checking' && aiStatus !== 'ready' ? (
                <div className="border border-ivory/25 bg-charcoal/50 p-3.5 font-mono text-xs text-ivory/85">
                  {aiStatusMsg}
                </div>
              ) : null}

              {aiError ? (
                <div
                  role="alert"
                  className="border border-charcoal bg-lime p-3 text-xs font-semibold text-charcoal"
                >
                  {aiError}
                </div>
              ) : null}

              {aiLoading ? (
                <LoadingState label="Running Gemini executive synthesis..." />
              ) : aiReport ? (
                <div className="space-y-4 border-t border-ivory/20 pt-4">
                  <div className="border border-ivory/25 bg-charcoal/45 p-4 space-y-2">
                    <div className="flex items-center justify-between font-mono text-[11px] uppercase text-lime">
                      <span>EXECUTIVE SUMMARY</span>
                      <span>{aiReport.model || 'GEMINI'}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-ivory">{aiReport.executiveSummary}</p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="border border-ivory/25 bg-charcoal/45 p-4 space-y-2">
                      <p className="font-mono text-[11px] uppercase text-lime">
                        TOP PROBLEM THEMES
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-ivory/90">
                        {aiReport.topProblemThemes.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="border border-ivory/25 bg-charcoal/45 p-4 space-y-2">
                      <p className="font-mono text-[11px] uppercase text-lime">
                        REPEATED INFRASTRUCTURE ALERTS
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-xs text-ivory/90">
                        {aiReport.repeatedInfrastructureAlerts.map((a) => (
                          <li key={a}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <p className="font-mono text-[11px] uppercase text-lime">
                      GEMINI RECOMMENDED ACTIONS (ADVISORY ONLY)
                    </p>
                    <div className="grid gap-3 md:grid-cols-2">
                      {aiReport.recommendedActions.map((rec, idx) => (
                        <div
                          key={`${rec.department}-${idx}`}
                          className="border border-charcoal bg-ivory p-3.5 text-charcoal space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold uppercase text-forest">
                              {rec.department}
                            </span>
                            <Badge variant={rec.priority === 'Critical' ? 'lime' : 'forest'}>
                              {rec.priority}
                            </Badge>
                          </div>
                          <p className="font-heading text-sm font-bold">{rec.action}</p>
                          <p className="text-xs text-charcoal/75">{rec.expectedImpact}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

import { formatSupabaseError, getSupabaseClient } from '@/integrations/supabase'
import type {
  AdminAnalyticsSummary,
  CategoryBreakdownItem,
  DepartmentBreakdownItem,
  PriorityBreakdownItem,
  RepeatedProblemCluster,
  ResolutionTrendItem,
  SuggestedAdminAction,
} from '@/types'

const PRIORITY_ORDER: Array<PriorityBreakdownItem['priority']> = [
  'urgent',
  'high',
  'medium',
  'low',
]

export const analyticsService = {
  /**
   * Fetches only the minimal complaint columns required for aggregation (never signs image URLs)
   * alongside a head-only student count.
   */
  async getAdminSummary(): Promise<AdminAnalyticsSummary> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      return {
        totalStudents: 0,
        totalComplaints: 0,
        openComplaints: 0,
        highPriorityOpenCount: 0,
        resolvedComplaints: 0,
        avgResolutionHours: null,
        categoryBreakdown: [],
        departmentBreakdown: [],
        priorityBreakdown: PRIORITY_ORDER.map((priority) => ({ priority, count: 0 })),
        repeatedProblems: [],
        resolutionTrends: [],
        suggestedActions: [],
        updatedAt: new Date().toISOString(),
      }
    }

    const [complaintsResult, studentCountResult] = await Promise.all([
      supabase
        .from('complaints')
        .select(
          'id, title, category, priority, status, location_label, assigned_department, created_at, updated_at',
        )
        .order('created_at', { ascending: false }),
      supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'student'),
    ])

    if (complaintsResult.error) {
      throw formatSupabaseError(complaintsResult.error, 'complaints')
    }
    if (studentCountResult.error) {
      throw formatSupabaseError(studentCountResult.error, 'profiles')
    }

    const complaints = complaintsResult.data ?? []
    const totalStudents = studentCountResult.count ?? 0
    const breakdownMap = new Map<string, CategoryBreakdownItem>()
    const deptMap = new Map<string, DepartmentBreakdownItem>()
    const priorityMap = new Map<PriorityBreakdownItem['priority'], number>()
    const clusterMap = new Map<string, RepeatedProblemCluster>()

    let openComplaints = 0
    let highPriorityOpenCount = 0
    let resolvedComplaints = 0
    let totalResolutionMs = 0

    const nowMs = Date.now()
    const sevenDaysMs = 7 * 86_400_000
    const thirtyDaysMs = 30 * 86_400_000
    const ninetyDaysMs = 90 * 86_400_000

    const trends: ResolutionTrendItem[] = [
      { period: 'Last 7 Days', submitted: 0, resolved: 0 },
      { period: 'Last 30 Days', submitted: 0, resolved: 0 },
      { period: 'Last 90 Days', submitted: 0, resolved: 0 },
    ]

    for (const item of complaints) {
      const createdMs = Date.parse(item.created_at)
      const ageMs = Number.isFinite(createdMs) ? nowMs - createdMs : Number.POSITIVE_INFINITY

      if (ageMs <= sevenDaysMs) trends[0].submitted += 1
      if (ageMs <= thirtyDaysMs) trends[1].submitted += 1
      if (ageMs <= ninetyDaysMs) trends[2].submitted += 1

      if (item.status === 'resolved') {
        resolvedComplaints += 1
        const updatedMs = Date.parse(item.updated_at)
        const diff = updatedMs - createdMs
        if (Number.isFinite(diff) && diff >= 0) {
          totalResolutionMs += diff
        }
        const resolvedAgeMs = Number.isFinite(updatedMs) ? nowMs - updatedMs : Number.POSITIVE_INFINITY
        if (resolvedAgeMs <= sevenDaysMs) trends[0].resolved += 1
        if (resolvedAgeMs <= thirtyDaysMs) trends[1].resolved += 1
        if (resolvedAgeMs <= ninetyDaysMs) trends[2].resolved += 1
      } else {
        openComplaints += 1
        if (item.priority === 'urgent' || item.priority === 'high') {
          highPriorityOpenCount += 1
        }
      }

      const existing = breakdownMap.get(item.category) ?? {
        category: item.category,
        count: 0,
        resolvedCount: 0,
      }
      existing.count += 1
      if (item.status === 'resolved') existing.resolvedCount += 1
      breakdownMap.set(item.category, existing)

      const deptName = (item.assigned_department ?? '').trim() || 'Unassigned'
      const deptEntry = deptMap.get(deptName) ?? {
        department: deptName,
        count: 0,
        resolvedCount: 0,
      }
      deptEntry.count += 1
      if (item.status === 'resolved') deptEntry.resolvedCount += 1
      deptMap.set(deptName, deptEntry)

      priorityMap.set(item.priority, (priorityMap.get(item.priority) ?? 0) + 1)

      const normalizedLoc = (item.location_label ?? 'General Campus').trim()
      const clusterKey = `${item.category}::${normalizedLoc.toLowerCase()}`
      const cluster = clusterMap.get(clusterKey) ?? {
        key: clusterKey,
        category: item.category,
        locationLabel: normalizedLoc,
        occurrences: 0,
        openCount: 0,
        sampleTitles: [],
      }
      cluster.occurrences += 1
      if (item.status !== 'resolved') cluster.openCount += 1
      if (cluster.sampleTitles.length < 2 && !cluster.sampleTitles.includes(item.title)) {
        cluster.sampleTitles.push(item.title)
      }
      clusterMap.set(clusterKey, cluster)
    }

    const avgResolutionHours =
      resolvedComplaints > 0
        ? Math.round((totalResolutionMs / resolvedComplaints / 3_600_000) * 10) / 10
        : null

    const categoryBreakdown = Array.from(breakdownMap.values()).sort(
      (a, b) => b.count - a.count,
    )
    const departmentBreakdown = Array.from(deptMap.values()).sort(
      (a, b) => b.count - a.count,
    )
    const priorityBreakdown: PriorityBreakdownItem[] = PRIORITY_ORDER.map((priority) => ({
      priority,
      count: priorityMap.get(priority) ?? 0,
    }))
    const repeatedProblems = Array.from(clusterMap.values())
      .filter((c) => c.occurrences >= 2)
      .sort((a, b) => b.occurrences - a.occurrences)

    const suggestedActions: SuggestedAdminAction[] = []
    const urgentOpen = complaints.filter(
      (c) => c.priority === 'urgent' && c.status !== 'resolved',
    ).length
    if (urgentOpen > 0) {
      suggestedActions.push({
        id: 'act-urgent',
        severity: 'urgent',
        title: `Triage ${urgentOpen} unresolved urgent ticket${urgentOpen > 1 ? 's' : ''}`,
        rationale:
          'Urgent tickets remain open in the queue and require immediate departmental assignment.',
      })
    }

    if (repeatedProblems.length > 0) {
      const topCluster = repeatedProblems[0]
      suggestedActions.push({
        id: 'act-cluster',
        severity: 'high',
        title: `Inspect ${topCluster.locationLabel} (${topCluster.category.replace('_', ' ')})`,
        rationale: `${topCluster.occurrences} reports reference this category and location (${topCluster.openCount} still active).`,
      })
    }

    if (categoryBreakdown.length > 0) {
      const topCategory = categoryBreakdown[0]
      const unresolvedInTop = topCategory.count - topCategory.resolvedCount
      if (unresolvedInTop > 0) {
        suggestedActions.push({
          id: 'act-category',
          severity: 'medium',
          title: `Allocate bandwidth to ${topCategory.category.replace('_', ' ')}`,
          rationale: `Highest ticket volume category (${topCategory.count} total, ${unresolvedInTop} pending resolution).`,
        })
      }
    }

    return {
      totalStudents,
      totalComplaints: complaints.length,
      openComplaints,
      highPriorityOpenCount,
      resolvedComplaints,
      avgResolutionHours,
      categoryBreakdown,
      departmentBreakdown,
      priorityBreakdown,
      repeatedProblems,
      resolutionTrends: trends,
      suggestedActions,
      updatedAt: new Date().toISOString(),
    }
  },
}

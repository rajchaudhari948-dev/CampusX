export interface AnalyticsMetric {
  id: string
  label: string
  value: number | string
  delta?: string
  unit?: string
}

export interface CategoryBreakdownItem {
  category: string
  count: number
  resolvedCount: number
}

export interface DepartmentBreakdownItem {
  department: string
  count: number
  resolvedCount: number
}

export interface ResolutionTrendItem {
  period: string
  submitted: number
  resolved: number
}

export interface PriorityBreakdownItem {
  priority: 'low' | 'medium' | 'high' | 'urgent'
  count: number
}

export interface RepeatedProblemCluster {
  key: string
  category: string
  locationLabel: string
  occurrences: number
  openCount: number
  sampleTitles: string[]
}

export interface SuggestedAdminAction {
  id: string
  severity: 'urgent' | 'high' | 'medium'
  title: string
  rationale: string
}

export interface AdminAnalyticsSummary {
  totalStudents: number
  totalComplaints: number
  openComplaints: number
  highPriorityOpenCount: number
  resolvedComplaints: number
  avgResolutionHours: number | null
  categoryBreakdown: CategoryBreakdownItem[]
  departmentBreakdown: DepartmentBreakdownItem[]
  priorityBreakdown: PriorityBreakdownItem[]
  repeatedProblems: RepeatedProblemCluster[]
  resolutionTrends: ResolutionTrendItem[]
  suggestedActions: SuggestedAdminAction[]
  updatedAt: string
}

export interface AdminAiInsightsRecommendation {
  priority: 'Critical' | 'High' | 'Medium' | 'Low'
  department: string
  action: string
  expectedImpact: string
}

export interface AdminAiInsightsReport {
  executiveSummary: string
  topProblemThemes: string[]
  repeatedInfrastructureAlerts: string[]
  recommendedActions: AdminAiInsightsRecommendation[]
  model?: string
  generatedAt: string
}

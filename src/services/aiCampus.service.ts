import { invokeGeminiAction } from '@/integrations/gemini'
import { formatSupabaseError, getSupabaseClient } from '@/integrations/supabase'
import type {
  AdminAiInsightsReport,
  ComplaintAiAnalysis,
  ComplaintAiReviewStatus,
  PotentialDuplicateMatch,
} from '@/types'

function isValidAnalysis(raw: unknown): raw is ComplaintAiAnalysis {
  if (!raw || typeof raw !== 'object') return false
  const obj = raw as Record<string, unknown>
  return (
    typeof obj.complaintId === 'string' &&
    typeof obj.severity === 'string' &&
    typeof obj.recommendedDepartment === 'string' &&
    typeof obj.suggestedAction === 'string'
  )
}

function parseDuplicateArray(raw: unknown): PotentialDuplicateMatch[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is PotentialDuplicateMatch => {
    if (!item || typeof item !== 'object') return false
    const d = item as Record<string, unknown>
    return typeof d.complaintId === 'string' && typeof d.title === 'string'
  })
}

export const aiCampusService = {
  async classifyComplaint(
    complaintId: string,
    signal?: AbortSignal,
  ): Promise<{ analysis: ComplaintAiAnalysis; persisted: boolean }> {
    const result = await invokeGeminiAction<{
      analysis?: ComplaintAiAnalysis
      persisted?: boolean
    }>(
      {
        action: 'classify_complaint',
        complaintId,
      },
      signal,
    )

    if (!result || !isValidAnalysis(result.analysis)) {
      throw new Error('AI returned an invalid complaint classification payload.')
    }

    return {
      analysis: {
        ...result.analysis,
        potentialDuplicates: parseDuplicateArray(result.analysis.potentialDuplicates),
      },
      persisted: Boolean(result.persisted),
    }
  },

  async updateReviewStatus(
    complaintId: string,
    adminReviewStatus: ComplaintAiReviewStatus,
  ): Promise<void> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error('Supabase is not configured.')
    }

    const { error } = await supabase
      .from('complaint_ai_analyses')
      .update({
        admin_review_status: adminReviewStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('complaint_id', complaintId)

    if (error) throw formatSupabaseError(error, 'complaint_ai_analyses')
  },

  async generateAdminInsights(signal?: AbortSignal): Promise<AdminAiInsightsReport> {
    const report = await invokeGeminiAction<AdminAiInsightsReport>(
      {
        action: 'admin_insights',
      },
      signal,
    )

    if (
      !report ||
      typeof report.executiveSummary !== 'string' ||
      !Array.isArray(report.recommendedActions)
    ) {
      throw new Error('AI returned an invalid insights report.')
    }

    return report
  },
}

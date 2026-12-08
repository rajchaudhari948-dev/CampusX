export type ComplaintStatus = 'open' | 'in_review' | 'resolved' | 'escalated'

export type ComplaintPriority = 'low' | 'medium' | 'high' | 'urgent'

export type ComplaintCategory =
  | 'infrastructure'
  | 'hostel'
  | 'academics'
  | 'it_network'
  | 'safety'
  | 'other'

export type ComplaintAiSeverity = 'Critical' | 'High' | 'Medium' | 'Low'

export type ComplaintAiUrgency = 'Immediate' | '24 Hours' | '72 Hours' | 'Routine'

export type ComplaintAiAnalysisStatus = 'pending' | 'completed' | 'failed'

export type ComplaintAiReviewStatus =
  | 'pending_review'
  | 'accepted'
  | 'overridden'
  | 'dismissed'

export interface PotentialDuplicateMatch {
  complaintId: string
  title: string
  category: ComplaintCategory
  locationLabel?: string
  similarityScore: number
  reason: string
  createdAt: string
}

export interface ComplaintAiAnalysis {
  complaintId: string
  analysisStatus: ComplaintAiAnalysisStatus
  suggestedCategory?: ComplaintCategory
  severity?: ComplaintAiSeverity
  urgency?: ComplaintAiUrgency
  recommendedDepartment?: string
  suggestedAction?: string
  rationale?: string
  potentialDuplicates: PotentialDuplicateMatch[]
  adminReviewStatus: ComplaintAiReviewStatus
  model?: string
  errorMessage?: string
  analyzedAt?: string
}

export interface Complaint {
  id: string
  title: string
  description: string
  category: ComplaintCategory
  priority: ComplaintPriority
  status: ComplaintStatus
  locationLabel?: string
  imageUrl?: string
  studentId: string
  assignedDepartment?: string
  adminNotes?: string
  aiAnalysis?: ComplaintAiAnalysis
  createdAt: string
  updatedAt: string
}

export interface CreateComplaintInput {
  title: string
  description: string
  category: ComplaintCategory
  priority: ComplaintPriority
  locationLabel?: string
  imageFile?: File | null
}

export interface UpdateComplaintInput {
  status?: ComplaintStatus
  priority?: ComplaintPriority
  assignedDepartment?: string
  adminNotes?: string
}

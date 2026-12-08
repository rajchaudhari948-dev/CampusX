import { formatSupabaseError, getSupabaseClient } from '@/integrations/supabase'
import {
  DEFAULT_PAGE_SIZE,
  type Complaint,
  type ComplaintAiAnalysis,
  type ComplaintCategory,
  type ComplaintPriority,
  type ComplaintStatus,
  type CreateComplaintInput,
  type PaginatedResult,
  type PotentialDuplicateMatch,
  type UpdateComplaintInput,
} from '@/types'

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
])
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

function sanitizeSearchFilter(raw: string): string {
  return raw.replace(/[,%()*\\]/g, ' ').trim()
}

function normalizePagination(page?: number, pageSize?: number) {
  const safeSize = Math.min(Math.max(1, pageSize ?? DEFAULT_PAGE_SIZE), 50)
  const safePage = Math.max(1, page ?? 1)
  const from = (safePage - 1) * safeSize
  const to = from + safeSize - 1
  return { safePage, safeSize, from, to }
}

function emptyPage<T>(page: number, pageSize: number): PaginatedResult<T> {
  return { items: [], totalCount: 0, page, pageSize, totalPages: 1 }
}

function mapComplaint(row: {
  id: string
  title: string
  description: string
  category: Complaint['category']
  priority: Complaint['priority']
  status: ComplaintStatus
  location_label: string | null
  image_url: string | null
  student_id: string
  assigned_department: string | null
  admin_notes: string | null
  created_at: string
  updated_at: string
}): Complaint {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    locationLabel: row.location_label ?? undefined,
    imageUrl: row.image_url ?? undefined,
    studentId: row.student_id,
    assignedDepartment: row.assigned_department ?? undefined,
    adminNotes: row.admin_notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function uploadComplaintImage(studentId: string, file: File): Promise<string> {
  const supabase = getSupabaseClient()
  if (!supabase) {
    throw new Error('Supabase is not configured. Unable to upload attachment.')
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported image format. Upload JPEG, PNG, WebP, or AVIF.')
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image attachment must be 5 MB or smaller.')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'webp'
  const filePath = `${studentId}/${crypto.randomUUID()}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from('complaint-evidence')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    })

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`)
  }

  return filePath
}

async function hydrateAiAnalyses(complaints: Complaint[]): Promise<Complaint[]> {
  const supabase = getSupabaseClient()
  if (!supabase || complaints.length === 0) return complaints

  const ids = complaints.map((c) => c.id)
  const { data, error } = await supabase
    .from('complaint_ai_analyses')
    .select('*')
    .in('complaint_id', ids)

  // Non-fatal if Phase 4 SQL migration 003_phase4_ai_brain.sql has not been applied yet
  if (error || !data) return complaints

  const analysisMap = new Map<string, ComplaintAiAnalysis>()
  for (const row of data) {
    const rawDuplicates = Array.isArray(row.potential_duplicates)
      ? (row.potential_duplicates as PotentialDuplicateMatch[])
      : []

    analysisMap.set(row.complaint_id, {
      complaintId: row.complaint_id,
      analysisStatus: row.analysis_status,
      suggestedCategory: row.suggested_category ?? undefined,
      severity: row.severity ?? undefined,
      urgency: row.urgency ?? undefined,
      recommendedDepartment: row.recommended_department ?? undefined,
      suggestedAction: row.suggested_action ?? undefined,
      rationale: row.rationale ?? undefined,
      potentialDuplicates: rawDuplicates,
      adminReviewStatus: row.admin_review_status,
      model: row.model ?? undefined,
      errorMessage: row.error_message ?? undefined,
      analyzedAt: row.analyzed_at ?? undefined,
    })
  }

  return complaints.map((c) => {
    const ai = analysisMap.get(c.id)
    return ai ? { ...c, aiAnalysis: ai } : c
  })
}

async function resolveComplaintImageUrls(complaints: Complaint[]): Promise<Complaint[]> {
  const supabase = getSupabaseClient()
  if (!supabase) return complaints

  const pathsToSign = complaints
    .map((c) => c.imageUrl)
    .filter((u): u is string => Boolean(u && !u.startsWith('http')))

  if (pathsToSign.length === 0) return complaints

  const { data, error } = await supabase.storage
    .from('complaint-evidence')
    .createSignedUrls(pathsToSign, 3600)

  if (error || !data) return complaints

  const signedMap = new Map<string, string>()
  for (const entry of data) {
    if (entry.path && entry.signedUrl) {
      signedMap.set(entry.path, entry.signedUrl)
    }
  }

  return complaints.map((c) =>
    c.imageUrl && signedMap.has(c.imageUrl)
      ? { ...c, imageUrl: signedMap.get(c.imageUrl) }
      : c,
  )
}

export interface ListStudentComplaintsParams {
  studentId?: string
  page?: number
  pageSize?: number
  status?: 'all' | ComplaintStatus
}

export interface ListAllComplaintsParams {
  page?: number
  pageSize?: number
  status?: 'all' | ComplaintStatus
  category?: 'all' | ComplaintCategory
  priority?: 'all' | ComplaintPriority
  search?: string
}

export const complaintsService = {
  async getStudentComplaintCounts(
    studentId?: string,
  ): Promise<{ active: number; resolved: number; total: number }> {
    const supabase = getSupabaseClient()
    if (!supabase || !studentId) return { active: 0, resolved: 0, total: 0 }

    const { data, error } = await supabase
      .from('complaints')
      .select('status')
      .eq('student_id', studentId)

    if (error) throw formatSupabaseError(error, 'complaints')

    const rows = data ?? []
    let resolved = 0
    for (const r of rows) {
      if (r.status === 'resolved') resolved += 1
    }
    return {
      active: rows.length - resolved,
      resolved,
      total: rows.length,
    }
  },

  async listStudentComplaints(
    params: ListStudentComplaintsParams = {},
  ): Promise<PaginatedResult<Complaint>> {
    const { safePage, safeSize, from, to } = normalizePagination(params.page, params.pageSize)
    const supabase = getSupabaseClient()
    if (!supabase || !params.studentId) {
      return emptyPage<Complaint>(safePage, safeSize)
    }

    let query = supabase
      .from('complaints')
      .select('*', { count: 'exact' })
      .eq('student_id', params.studentId)

    if (params.status && params.status !== 'all') {
      query = query.eq('status', params.status)
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) throw formatSupabaseError(error, 'complaints')

    const signed = await resolveComplaintImageUrls((data ?? []).map(mapComplaint))
    const items = await hydrateAiAnalyses(signed)
    const totalCount = count ?? items.length

    return {
      items,
      totalCount,
      page: safePage,
      pageSize: safeSize,
      totalPages: Math.max(1, Math.ceil(totalCount / safeSize)),
    }
  },

  async listAllComplaints(
    params: ListAllComplaintsParams = {},
  ): Promise<PaginatedResult<Complaint>> {
    const { safePage, safeSize, from, to } = normalizePagination(params.page, params.pageSize)
    const supabase = getSupabaseClient()
    if (!supabase) {
      return emptyPage<Complaint>(safePage, safeSize)
    }

    let query = supabase.from('complaints').select('*', { count: 'exact' })

    if (params.status && params.status !== 'all') {
      query = query.eq('status', params.status)
    }
    if (params.category && params.category !== 'all') {
      query = query.eq('category', params.category)
    }
    if (params.priority && params.priority !== 'all') {
      query = query.eq('priority', params.priority)
    }
    const cleanSearch = sanitizeSearchFilter(params.search ?? '')
    if (cleanSearch) {
      query = query.or(
        `title.ilike.%${cleanSearch}%,description.ilike.%${cleanSearch}%,location_label.ilike.%${cleanSearch}%`,
      )
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) throw formatSupabaseError(error, 'complaints')

    const signed = await resolveComplaintImageUrls((data ?? []).map(mapComplaint))
    const items = await hydrateAiAnalyses(signed)
    const totalCount = count ?? items.length

    return {
      items,
      totalCount,
      page: safePage,
      pageSize: safeSize,
      totalPages: Math.max(1, Math.ceil(totalCount / safeSize)),
    }
  },

  async createComplaint(studentId: string, input: CreateComplaintInput): Promise<Complaint> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error('Supabase is not configured. Unable to submit complaint.')
    }

    let imageUrl: string | null = null
    if (input.imageFile) {
      imageUrl = await uploadComplaintImage(studentId, input.imageFile)
    }

    const { data, error } = await supabase
      .from('complaints')
      .insert({
        student_id: studentId,
        title: input.title,
        description: input.description,
        category: input.category,
        priority: input.priority,
        location_label: input.locationLabel ?? null,
        image_url: imageUrl,
      })
      .select('*')
      .single()

    if (error) throw formatSupabaseError(error, 'complaints')
    const [resolved] = await resolveComplaintImageUrls([mapComplaint(data)])
    return resolved
  },

  async updateComplaint(id: string, input: UpdateComplaintInput): Promise<Complaint> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error('Supabase is not configured. Unable to update complaint.')
    }

    const payload: {
      status?: ComplaintStatus
      priority?: Complaint['priority']
      assigned_department?: string | null
      admin_notes?: string | null
      updated_at: string
    } = {
      updated_at: new Date().toISOString(),
    }

    if (input.status !== undefined) payload.status = input.status
    if (input.priority !== undefined) payload.priority = input.priority
    if (input.assignedDepartment !== undefined) {
      payload.assigned_department = input.assignedDepartment.trim() || null
    }
    if (input.adminNotes !== undefined) {
      payload.admin_notes = input.adminNotes.trim() || null
    }

    const { data, error } = await supabase
      .from('complaints')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single()

    if (error) throw formatSupabaseError(error, 'complaints')
    const [resolved] = await resolveComplaintImageUrls([mapComplaint(data)])
    return resolved
  },

  async updateComplaintStatus(id: string, status: ComplaintStatus): Promise<Complaint> {
    return this.updateComplaint(id, { status })
  },
}

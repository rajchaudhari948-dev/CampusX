import { formatSupabaseError, getSupabaseClient, type Database } from '@/integrations/supabase'
import {
  DEFAULT_PAGE_SIZE,
  type CreateOpportunityInput,
  type Opportunity,
  type OpportunityCategory,
  type PaginatedResult,
  type UpdateOpportunityInput,
} from '@/types'
import { parseSafeHttpsUrl } from '@/utils'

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

function mapOpportunity(row: {
  id: string
  title: string
  organization: string
  category: Opportunity['category']
  deadline: string
  location: string
  summary: string
  apply_url: string | null
  tags: string[]
  is_published: boolean
  created_at: string
}): Opportunity {
  return {
    id: row.id,
    title: row.title,
    organization: row.organization,
    category: row.category,
    deadline: row.deadline,
    location: row.location,
    summary: row.summary,
    applyUrl: parseSafeHttpsUrl(row.apply_url) ?? undefined,
    tags: row.tags ?? [],
    isPublished: row.is_published,
    createdAt: row.created_at,
  }
}

function validateApplyUrl(raw?: string): string | null {
  if (!raw || !raw.trim()) return null
  const safe = parseSafeHttpsUrl(raw)
  if (!safe) {
    throw new Error('Application URL must start with https:// and be a valid external URL.')
  }
  return safe
}

export interface ListOpportunitiesParams {
  page?: number
  pageSize?: number
  category?: 'all' | OpportunityCategory
  search?: string
}

export const opportunitiesService = {
  async listOpportunities(
    params: ListOpportunitiesParams = {},
  ): Promise<PaginatedResult<Opportunity>> {
    const { safePage, safeSize, from, to } = normalizePagination(params.page, params.pageSize)
    const supabase = getSupabaseClient()
    if (!supabase) {
      return { items: [], totalCount: 0, page: safePage, pageSize: safeSize, totalPages: 1 }
    }

    let query = supabase
      .from('opportunities')
      .select('*', { count: 'exact' })
      .eq('is_published', true)

    if (params.category && params.category !== 'all') {
      query = query.eq('category', params.category)
    }
    const cleanSearch = sanitizeSearchFilter(params.search ?? '')
    if (cleanSearch) {
      query = query.or(
        `title.ilike.%${cleanSearch}%,organization.ilike.%${cleanSearch}%,location.ilike.%${cleanSearch}%,summary.ilike.%${cleanSearch}%`,
      )
    }

    const { data, count, error } = await query
      .order('deadline', { ascending: true })
      .range(from, to)

    if (error) throw formatSupabaseError(error, 'opportunities')

    const items = (data ?? []).map(mapOpportunity)
    const totalCount = count ?? items.length
    return {
      items,
      totalCount,
      page: safePage,
      pageSize: safeSize,
      totalPages: Math.max(1, Math.ceil(totalCount / safeSize)),
    }
  },

  async listAllOpportunities(
    params: ListOpportunitiesParams = {},
  ): Promise<PaginatedResult<Opportunity>> {
    const { safePage, safeSize, from, to } = normalizePagination(params.page, params.pageSize)
    const supabase = getSupabaseClient()
    if (!supabase) {
      return { items: [], totalCount: 0, page: safePage, pageSize: safeSize, totalPages: 1 }
    }

    let query = supabase.from('opportunities').select('*', { count: 'exact' })

    if (params.category && params.category !== 'all') {
      query = query.eq('category', params.category)
    }
    const cleanSearch = sanitizeSearchFilter(params.search ?? '')
    if (cleanSearch) {
      query = query.or(
        `title.ilike.%${cleanSearch}%,organization.ilike.%${cleanSearch}%,location.ilike.%${cleanSearch}%`,
      )
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) throw formatSupabaseError(error, 'opportunities')

    const items = (data ?? []).map(mapOpportunity)
    const totalCount = count ?? items.length
    return {
      items,
      totalCount,
      page: safePage,
      pageSize: safeSize,
      totalPages: Math.max(1, Math.ceil(totalCount / safeSize)),
    }
  },

  async createOpportunity(
    createdBy: string,
    input: CreateOpportunityInput,
  ): Promise<Opportunity> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error('Supabase is not configured. Unable to publish event or opportunity.')
    }

    const safeApplyUrl = validateApplyUrl(input.applyUrl)

    const { data, error } = await supabase
      .from('opportunities')
      .insert({
        title: input.title.trim(),
        organization: input.organization.trim(),
        category: input.category,
        deadline: input.deadline,
        location: input.location.trim(),
        summary: input.summary.trim(),
        apply_url: safeApplyUrl,
        tags: input.tags ?? [],
        is_published: input.isPublished ?? true,
        created_by: createdBy,
      })
      .select('*')
      .single()

    if (error) throw formatSupabaseError(error, 'opportunities')
    return mapOpportunity(data)
  },

  async updateOpportunity(id: string, input: UpdateOpportunityInput): Promise<Opportunity> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error('Supabase is not configured. Unable to update event or opportunity.')
    }

    const payload: Database['public']['Tables']['opportunities']['Update'] = {}
    if (input.title !== undefined) payload.title = input.title.trim()
    if (input.organization !== undefined) payload.organization = input.organization.trim()
    if (input.category !== undefined) payload.category = input.category
    if (input.deadline !== undefined) payload.deadline = input.deadline
    if (input.location !== undefined) payload.location = input.location.trim()
    if (input.summary !== undefined) payload.summary = input.summary.trim()
    if (input.applyUrl !== undefined) payload.apply_url = validateApplyUrl(input.applyUrl)
    if (input.tags !== undefined) payload.tags = input.tags
    if (input.isPublished !== undefined) payload.is_published = input.isPublished

    const { data, error } = await supabase
      .from('opportunities')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single()

    if (error) throw formatSupabaseError(error, 'opportunities')
    return mapOpportunity(data)
  },

  async deleteOpportunity(id: string): Promise<void> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error('Supabase is not configured. Unable to delete event or opportunity.')
    }

    const { error } = await supabase.from('opportunities').delete().eq('id', id)
    if (error) throw formatSupabaseError(error, 'opportunities')
  },
}

import { formatSupabaseError, getSupabaseClient, setSessionPersistence } from '@/integrations/supabase'
import {
  DEFAULT_PAGE_SIZE,
  type PaginatedResult,
  type RegisterStudentInput,
  type SignInCredentials,
  type UpdateProfileInput,
  type UserProfile,
  type UserRole,
} from '@/types'

function sanitizeSearchFilter(raw: string): string {
  return raw.replace(/[,%()*\\]/g, ' ').trim()
}

function mapProfileRow(row: {
  id: string
  full_name: string
  email: string
  role: UserRole
  department: string | null
  year_of_study: string | null
  student_id: string | null
  created_at: string
}): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    department: row.department ?? undefined,
    yearOfStudy: row.year_of_study ?? undefined,
    studentId: row.student_id ?? undefined,
    createdAt: row.created_at,
  }
}

export interface ListStudentsParams {
  page?: number
  pageSize?: number
  search?: string
  department?: string
}

export const authService = {
  /**
   * Fetches the authenticated user's profile exclusively from the RLS-protected
   * `public.profiles` table. If an auth user exists without a profile row, throws
   * a recoverable error rather than synthesizing an incomplete session or assigning privileges.
   */
  async getCurrentProfile(): Promise<UserProfile | null> {
    const supabase = getSupabaseClient()
    if (!supabase) return null

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) return null

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle()

    if (error) {
      throw formatSupabaseError(error, 'profiles')
    }

    if (!data) {
      throw new Error(
        'Profile record missing: your authentication account exists in auth.users, but no corresponding row exists in public.profiles. Sign out and re-register, or contact an administrator to provision your profile.',
      )
    }

    return mapProfileRow(data)
  },

  async signInStudent(credentials: SignInCredentials): Promise<UserProfile> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
      )
    }

    setSessionPersistence(credentials.rememberSession ?? true)

    const { error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim(),
      password: credentials.password,
    })
    if (error) throw new Error(error.message)

    let profile: UserProfile | null = null
    try {
      profile = await this.getCurrentProfile()
    } catch (err) {
      await supabase.auth.signOut()
      throw err
    }

    if (!profile) {
      await supabase.auth.signOut()
      throw new Error('Authentication succeeded, but user profile could not be loaded.')
    }

    if (profile.role === 'admin') {
      await supabase.auth.signOut()
      throw new Error(
        'Administrator accounts must sign in through the Admin Login portal (/admin/login).',
      )
    }

    return profile
  },

  async signInAdmin(credentials: SignInCredentials): Promise<UserProfile> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
      )
    }

    setSessionPersistence(credentials.rememberSession ?? true)

    const { error } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim(),
      password: credentials.password,
    })
    if (error) throw new Error(error.message)

    let profile: UserProfile | null = null
    try {
      profile = await this.getCurrentProfile()
    } catch (err) {
      await supabase.auth.signOut()
      throw err
    }

    if (!profile || profile.role !== 'admin') {
      await supabase.auth.signOut()
      throw new Error('Access denied: this account does not have administrator privileges.')
    }

    return profile
  },

  /**
   * Registers a new student account. Role is strictly locked to 'student'
   * both here and in the database handle_new_user() trigger.
   */
  async registerStudent(
    input: RegisterStudentInput,
  ): Promise<{ requiresEmailVerification: boolean }> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
      )
    }

    setSessionPersistence(true)

    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          full_name: input.fullName.trim(),
          department: input.department.trim(),
          year_of_study: input.yearOfStudy.trim(),
          student_id: input.studentId.trim(),
        },
      },
    })

    if (error) throw new Error(error.message)

    if (data.session && data.user) {
      const { error: upsertError } = await supabase.from('profiles').upsert(
        {
          id: data.user.id,
          full_name: input.fullName.trim(),
          email: input.email.trim(),
          role: 'student',
          department: input.department.trim(),
          year_of_study: input.yearOfStudy.trim(),
          student_id: input.studentId.trim(),
        },
        { onConflict: 'id', ignoreDuplicates: true },
      )

      if (upsertError && !upsertError.message.toLowerCase().includes('duplicate')) {
        throw formatSupabaseError(upsertError, 'profiles')
      }
    }

    return {
      requiresEmailVerification: !data.session,
    }
  },

  async requestPasswordReset(email: string): Promise<void> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
      )
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw new Error(error.message)
  },

  async updatePassword(newPassword: string): Promise<void> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error(
        'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
      )
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) throw new Error(error.message)
  },

  async updateCurrentProfile(
    userId: string,
    input: UpdateProfileInput,
  ): Promise<UserProfile> {
    const supabase = getSupabaseClient()
    if (!supabase) {
      throw new Error('Supabase is not configured. Unable to update profile.')
    }

    const { data, error } = await supabase
      .from('profiles')
      .update({
        full_name: input.fullName.trim(),
        department: input.department.trim() || null,
        year_of_study: input.yearOfStudy.trim() || null,
        student_id: input.studentId.trim() || null,
      })
      .eq('id', userId)
      .select('*')
      .single()

    if (error) throw formatSupabaseError(error, 'profiles')
    return mapProfileRow(data)
  },

  async listRegisteredStudents(
    params: ListStudentsParams = {},
  ): Promise<PaginatedResult<UserProfile>> {
    const pageSize = Math.min(Math.max(1, params.pageSize ?? DEFAULT_PAGE_SIZE), 50)
    const page = Math.max(1, params.page ?? 1)
    const from = (page - 1) * pageSize
    const to = from + pageSize - 1

    const supabase = getSupabaseClient()
    if (!supabase) {
      return { items: [], totalCount: 0, page, pageSize, totalPages: 1 }
    }

    let query = supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .eq('role', 'student')

    if (params.department && params.department !== 'all') {
      query = query.eq('department', params.department)
    }

    const cleanSearch = sanitizeSearchFilter(params.search ?? '')
    if (cleanSearch) {
      query = query.or(
        `full_name.ilike.%${cleanSearch}%,email.ilike.%${cleanSearch}%,student_id.ilike.%${cleanSearch}%`,
      )
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) throw formatSupabaseError(error, 'profiles')

    const items = (data ?? []).map(mapProfileRow)
    const totalCount = count ?? items.length

    return {
      items,
      totalCount,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(totalCount / pageSize)),
    }
  },

  async listStudentDepartments(): Promise<string[]> {
    const supabase = getSupabaseClient()
    if (!supabase) return []

    const { data, error } = await supabase
      .from('profiles')
      .select('department')
      .eq('role', 'student')
      .not('department', 'is', null)

    if (error) throw formatSupabaseError(error, 'profiles')

    const set = new Set<string>()
    for (const row of data ?? []) {
      if (row.department) set.add(row.department)
    }
    return Array.from(set).sort()
  },

  async signOut(): Promise<void> {
    const supabase = getSupabaseClient()
    setSessionPersistence(true)
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw new Error(error.message)
  },
}

import { formatSupabaseError, getSupabaseClient } from '@/integrations/supabase'
import type { CampusLocation } from '@/types'

export const campusMapService = {
  async listLocations(): Promise<CampusLocation[]> {
    const supabase = getSupabaseClient()
    if (!supabase) return []

    const { data, error } = await supabase
      .from('campus_locations')
      .select('*')
      .order('name', { ascending: true })

    if (error) throw formatSupabaseError(error, 'campus_locations')

    return (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      code: row.code,
      category: row.category,
      latitude: row.latitude,
      longitude: row.longitude,
      description: row.description,
      accessibilityNotes: row.accessibility_notes ?? undefined,
      openHours: row.open_hours ?? undefined,
    }))
  },
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          email: string
          role: 'student' | 'admin'
          department: string | null
          year_of_study: string | null
          student_id: string | null
          created_at: string
        }
        Insert: {
          id: string
          full_name: string
          email: string
          role?: 'student' | 'admin'
          department?: string | null
          year_of_study?: string | null
          student_id?: string | null
          created_at?: string
        }
        Update: {
          full_name?: string
          department?: string | null
          year_of_study?: string | null
          student_id?: string | null
        }
        Relationships: []
      }
      complaints: {
        Row: {
          id: string
          title: string
          description: string
          category: 'infrastructure' | 'hostel' | 'academics' | 'it_network' | 'safety' | 'other'
          priority: 'low' | 'medium' | 'high' | 'urgent'
          status: 'open' | 'in_review' | 'resolved' | 'escalated'
          location_label: string | null
          image_url: string | null
          student_id: string
          assigned_department: string | null
          admin_notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description: string
          category: 'infrastructure' | 'hostel' | 'academics' | 'it_network' | 'safety' | 'other'
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          status?: 'open' | 'in_review' | 'resolved' | 'escalated'
          location_label?: string | null
          image_url?: string | null
          student_id: string
          assigned_department?: string | null
          admin_notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          title?: string
          description?: string
          category?: 'infrastructure' | 'hostel' | 'academics' | 'it_network' | 'safety' | 'other'
          priority?: 'low' | 'medium' | 'high' | 'urgent'
          status?: 'open' | 'in_review' | 'resolved' | 'escalated'
          location_label?: string | null
          image_url?: string | null
          assigned_department?: string | null
          admin_notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      complaint_ai_analyses: {
        Row: {
          complaint_id: string
          analysis_status: 'pending' | 'completed' | 'failed'
          suggested_category:
            | 'infrastructure'
            | 'hostel'
            | 'academics'
            | 'it_network'
            | 'safety'
            | 'other'
            | null
          severity: 'Critical' | 'High' | 'Medium' | 'Low' | null
          urgency: 'Immediate' | '24 Hours' | '72 Hours' | 'Routine' | null
          recommended_department: string | null
          suggested_action: string | null
          rationale: string | null
          potential_duplicates: unknown
          admin_review_status: 'pending_review' | 'accepted' | 'overridden' | 'dismissed'
          model: string | null
          error_message: string | null
          analyzed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          complaint_id: string
          analysis_status?: 'pending' | 'completed' | 'failed'
          suggested_category?:
            | 'infrastructure'
            | 'hostel'
            | 'academics'
            | 'it_network'
            | 'safety'
            | 'other'
            | null
          severity?: 'Critical' | 'High' | 'Medium' | 'Low' | null
          urgency?: 'Immediate' | '24 Hours' | '72 Hours' | 'Routine' | null
          recommended_department?: string | null
          suggested_action?: string | null
          rationale?: string | null
          potential_duplicates?: unknown
          admin_review_status?: 'pending_review' | 'accepted' | 'overridden' | 'dismissed'
          model?: string | null
          error_message?: string | null
          analyzed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          analysis_status?: 'pending' | 'completed' | 'failed'
          suggested_category?:
            | 'infrastructure'
            | 'hostel'
            | 'academics'
            | 'it_network'
            | 'safety'
            | 'other'
            | null
          severity?: 'Critical' | 'High' | 'Medium' | 'Low' | null
          urgency?: 'Immediate' | '24 Hours' | '72 Hours' | 'Routine' | null
          recommended_department?: string | null
          suggested_action?: string | null
          rationale?: string | null
          potential_duplicates?: unknown
          admin_review_status?: 'pending_review' | 'accepted' | 'overridden' | 'dismissed'
          model?: string | null
          error_message?: string | null
          analyzed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      opportunities: {
        Row: {
          id: string
          title: string
          organization: string
          category: 'internship' | 'research' | 'hackathon' | 'workshop' | 'scholarship' | 'club_event'
          deadline: string
          location: string
          summary: string
          apply_url: string | null
          tags: string[]
          is_published: boolean
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          organization: string
          category: 'internship' | 'research' | 'hackathon' | 'workshop' | 'scholarship' | 'club_event'
          deadline: string
          location: string
          summary: string
          apply_url?: string | null
          tags?: string[]
          is_published?: boolean
          created_by?: string | null
          created_at?: string
        }
        Update: {
          title?: string
          organization?: string
          category?: 'internship' | 'research' | 'hackathon' | 'workshop' | 'scholarship' | 'club_event'
          deadline?: string
          location?: string
          summary?: string
          apply_url?: string | null
          tags?: string[]
          is_published?: boolean
        }
        Relationships: []
      }
      campus_locations: {
        Row: {
          id: string
          name: string
          code: string
          category: 'academic' | 'library' | 'hostel' | 'dining' | 'medical' | 'sports' | 'administration'
          latitude: number
          longitude: number
          description: string
          accessibility_notes: string | null
          open_hours: string | null
        }
        Insert: {
          id?: string
          name: string
          code: string
          category: 'academic' | 'library' | 'hostel' | 'dining' | 'medical' | 'sports' | 'administration'
          latitude: number
          longitude: number
          description: string
          accessibility_notes?: string | null
          open_hours?: string | null
        }
        Update: {
          name?: string
          code?: string
          category?: 'academic' | 'library' | 'hostel' | 'dining' | 'medical' | 'sports' | 'administration'
          latitude?: number
          longitude?: number
          description?: string
          accessibility_notes?: string | null
          open_hours?: string | null
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

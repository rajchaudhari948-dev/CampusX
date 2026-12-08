import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { env } from '@/integrations/env'
import type { Database } from './database.types'

const PERSISTENCE_PREF_KEY = 'campusx_remember_session'

function getPreferredMode(): 'local' | 'session' {
  if (typeof window === 'undefined') return 'local'
  try {
    return window.sessionStorage.getItem(PERSISTENCE_PREF_KEY) === 'false' ? 'session' : 'local'
  } catch {
    return 'local'
  }
}

export function setSessionPersistence(rememberSession: boolean): void {
  if (typeof window === 'undefined') return
  try {
    if (rememberSession) {
      window.sessionStorage.removeItem(PERSISTENCE_PREF_KEY)
    } else {
      window.sessionStorage.setItem(PERSISTENCE_PREF_KEY, 'false')
    }
  } catch {
    // Ignore storage restriction errors
  }
}

const sessionAwareStorage = {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null
    try {
      const mode = getPreferredMode()
      const primary = mode === 'session' ? window.sessionStorage : window.localStorage
      const secondary = mode === 'session' ? window.localStorage : window.sessionStorage
      return primary.getItem(key) ?? secondary.getItem(key)
    } catch {
      return null
    }
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return
    try {
      const mode = getPreferredMode()
      const target = mode === 'session' ? window.sessionStorage : window.localStorage
      const other = mode === 'session' ? window.localStorage : window.sessionStorage
      target.setItem(key, value)
      other.removeItem(key)
    } catch {
      // Ignore storage restriction errors
    }
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(key)
      window.sessionStorage.removeItem(key)
    } catch {
      // Ignore storage restriction errors
    }
  },
}

let clientInstance: SupabaseClient<Database> | null = null

export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!env.isSupabaseConfigured) {
    return null
  }

  if (!clientInstance) {
    try {
      clientInstance = createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          storage: sessionAwareStorage,
        },
      })
    } catch (err) {
      console.error(
        '[CAMPUSX] Failed to initialize Supabase client:',
        err instanceof Error ? err.message : 'Invalid Supabase configuration.',
      )
      return null
    }
  }

  return clientInstance
}

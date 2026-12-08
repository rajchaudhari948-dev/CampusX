interface AppEnvConfig {
  readonly appName: string
  readonly supabaseUrl: string
  readonly supabaseAnonKey: string
  readonly aiProxyUrl: string
  readonly campusCenter: readonly [number, number]
  readonly isSupabaseConfigured: boolean
  readonly isAiProxyConfigured: boolean
}

function cleanEnvValue(raw: string | undefined): string {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}

function normalizeSupabaseUrl(raw: string | undefined): string {
  const cleaned = cleanEnvValue(raw).replace(/\/+$/, '')
  if (!cleaned) return ''
  try {
    const parsed = new URL(cleaned)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin
    }
    return ''
  } catch {
    return ''
  }
}

function parseCoordinate(raw: string | undefined, fallback: number): number {
  const cleaned = cleanEnvValue(raw)
  if (!cleaned) return fallback
  const parsed = Number.parseFloat(cleaned)
  return Number.isFinite(parsed) ? parsed : fallback
}

// Keep static import.meta.env.VITE_* accesses so Vite inlines them at build time
const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL)
const supabaseAnonKey =
  cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY) ||
  cleanEnvValue(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) ||
  cleanEnvValue(import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY)
const aiProxyUrl = cleanEnvValue(import.meta.env.VITE_AI_PROXY_URL)

export const env: AppEnvConfig = {
  appName: cleanEnvValue(import.meta.env.VITE_APP_NAME) || 'CAMPUSX',
  supabaseUrl,
  supabaseAnonKey,
  aiProxyUrl,
  campusCenter: [
    parseCoordinate(import.meta.env.VITE_CAMPUS_CENTER_LAT, 28.6139),
    parseCoordinate(import.meta.env.VITE_CAMPUS_CENTER_LNG, 77.209),
  ],
  isSupabaseConfigured: Boolean(supabaseUrl && supabaseAnonKey),
  isAiProxyConfigured: Boolean(aiProxyUrl),
}

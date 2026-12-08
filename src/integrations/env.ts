interface AppEnvConfig {
  readonly appName: string
  readonly supabaseUrl: string
  readonly supabaseAnonKey: string
  readonly aiProxyUrl: string
  readonly campusCenter: readonly [number, number]
  readonly isSupabaseConfigured: boolean
  readonly isAiProxyConfigured: boolean
}

function parseCoordinate(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback
  const parsed = Number.parseFloat(raw)
  return Number.isFinite(parsed) ? parsed : fallback
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim()
const aiProxyUrl = (import.meta.env.VITE_AI_PROXY_URL ?? '').trim()

export const env: AppEnvConfig = {
  appName: (import.meta.env.VITE_APP_NAME ?? 'CAMPUSX').trim() || 'CAMPUSX',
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

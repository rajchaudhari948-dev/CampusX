/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY?: string
  readonly VITE_AI_PROXY_URL?: string
  readonly VITE_APP_NAME?: string
  readonly VITE_CAMPUS_CENTER_LAT?: string
  readonly VITE_CAMPUS_CENTER_LNG?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

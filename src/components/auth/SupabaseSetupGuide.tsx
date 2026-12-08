import { memo } from 'react'
import { Database, KeyRound, ShieldAlert } from 'lucide-react'

export interface SupabaseSetupGuideProps {
  context?: 'student' | 'admin' | 'register' | 'recovery'
}

export const SupabaseSetupGuide = memo(function SupabaseSetupGuide({
  context = 'student',
}: SupabaseSetupGuideProps) {
  return (
    <div
      role="status"
      className="mt-5 border-2 border-charcoal bg-ivory p-4 text-xs text-charcoal space-y-3"
    >
      <div className="flex items-center justify-between border-b border-charcoal pb-2">
        <span className="inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider text-forest">
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          Supabase Setup Required
        </span>
        <span className="bg-charcoal px-2 py-0.5 font-mono text-[10px] uppercase text-lime">
          AUTH_OFFLINE
        </span>
      </div>

      <p className="leading-relaxed text-charcoal/85">
        Authentication is disabled because Supabase environment variables are not configured.
        CAMPUSX never fakes login or bypasses authorization.
      </p>

      <ol className="list-decimal space-y-1.5 pl-4 font-mono text-[11px] leading-relaxed text-charcoal/90">
        <li>
          Copy <code>.env.example</code> to <code>.env.local</code> and add{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
        </li>
        <li>
          Run <code>supabase/migrations/001_auth_profiles.sql</code> in your Supabase SQL Editor
          to provision <code>public.profiles</code>, signup triggers, and RLS policies.
        </li>
        {context === 'admin' ? (
          <li>
            Promote an admin user directly in Supabase SQL Editor:{' '}
            <code>update public.profiles set role = &apos;admin&apos; where email = &apos;...&apos;;</code>
          </li>
        ) : (
          <li>Restart the Vite dev server after updating <code>.env.local</code>.</li>
        )}
      </ol>

      <div className="flex items-center gap-2 border-t border-soft-grey pt-2 font-mono text-[10px] uppercase tracking-wider text-forest">
        <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          <ShieldAlert className="mr-1 inline h-3 w-3" aria-hidden="true" />
          Never put SUPABASE_SERVICE_ROLE_KEY in frontend env files.
        </span>
      </div>
    </div>
  )
})

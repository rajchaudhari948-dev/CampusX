import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, KeyRound } from 'lucide-react'
import { SupabaseSetupGuide } from '@/components/auth'
import { Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks'

export default function ResetPasswordPage() {
  const { updatePassword, isConfigured, user } = useAuth()

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      await updatePassword(newPassword)
      setSuccess(true)
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Open this page from a valid Supabase password recovery link.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-lg px-4 py-12 sm:px-6 lg:py-16">
      <Card tone="white" className="border-2 border-charcoal">
        <div className="flex items-center justify-between border-b border-charcoal pb-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-forest">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>AUTH // RESET PASSWORD</span>
          </div>
          <Badge variant={isConfigured ? 'lime' : 'outline'}>
            {isConfigured ? 'RECOVERY' : 'SETUP REQUIRED'}
          </Badge>
        </div>

        <h1 className="mt-6 font-heading text-2xl font-bold text-charcoal">
          Set a New Password
        </h1>
        <p className="mt-1 text-sm text-charcoal/75">
          Complete password recovery using your active Supabase recovery session.
        </p>

        {!isConfigured ? <SupabaseSetupGuide context="recovery" /> : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mt-5 border border-charcoal bg-lime/50 p-3 text-xs font-semibold text-charcoal"
          >
            {errorMessage}
          </div>
        ) : null}

        {success ? (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 border border-charcoal bg-forest p-4 text-xs text-ivory"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
            <div className="space-y-1">
              <p>Your password has been updated.</p>
              <Link
                to={user?.role === 'admin' ? '/admin/dashboard' : '/login'}
                className="inline-block font-mono uppercase tracking-wider text-lime underline underline-offset-4"
              >
                Continue →
              </Link>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="reset-new-password"
              className="block font-mono text-xs uppercase tracking-wider text-charcoal"
            >
              New Password (Min. 8 Chars)
            </label>
            <input
              id="reset-new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="reset-confirm-password"
              className="block font-mono text-xs uppercase tracking-wider text-charcoal"
            >
              Confirm New Password
            </label>
            <input
              id="reset-confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting || !isConfigured}
            className="w-full"
          >
            {submitting ? 'Updating Password...' : 'Update Password'}
          </Button>
        </form>
      </Card>
    </section>
  )
}

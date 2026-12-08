import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react'
import { SupabaseSetupGuide } from '@/components/auth'
import { Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function AdminLoginPage() {
  const { user, error: authError, signInAdmin, signOut, requestPasswordReset, isConfigured, isLoading } =
    useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberSession, setRememberSession] = useState(true)
  const [showPassword, setShowPassword] = useState(false)

  const [forgotOpen, setForgotOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetStatus, setResetStatus] = useState<string | null>(null)
  const [resetSubmitting, setResetSubmitting] = useState(false)

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!isLoading && user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    )
  }

  const fromPath = (location.state as { from?: string } | null)?.from
  const redirectTarget =
    fromPath && fromPath.startsWith('/admin') && fromPath !== '/admin/login'
      ? fromPath
      : '/admin/dashboard'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMessage('Enter a valid administrator email address.')
      return
    }
    if (!password) {
      setErrorMessage('Enter your administrator password.')
      return
    }

    setSubmitting(true)
    try {
      await signInAdmin({
        email: email.trim(),
        password,
        rememberSession,
      })
      navigate(redirectTarget, { replace: true })
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to verify administrator credentials.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setResetStatus(null)

    const targetEmail = (resetEmail || email).trim()
    if (!EMAIL_REGEX.test(targetEmail)) {
      setErrorMessage('Enter your administrator email address.')
      return
    }

    setResetSubmitting(true)
    try {
      await requestPasswordReset(targetEmail)
      setResetStatus(`Password reset link sent to ${targetEmail}.`)
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to send reset link.')
    } finally {
      setResetSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-lg px-4 py-12 sm:px-6 lg:py-16">
      <Card tone="forest" className="border-2 border-charcoal">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ivory/20 pb-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-lime">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>ADMIN // RESTRICTED ACCESS</span>
          </div>
          <Badge variant={isConfigured ? 'lime' : 'outline'}>
            {isConfigured ? 'DB ROLE VERIFIED' : 'SETUP REQUIRED'}
          </Badge>
        </div>

        <h1 className="mt-6 font-heading text-2xl font-bold text-ivory sm:text-3xl">
          Administration Console Login
        </h1>
        <p className="mt-1 text-sm text-ivory/80">
          Dedicated entry for campus administrators. Accounts must carry the{' '}
          <code className="text-lime">admin</code> role in <code>public.profiles</code>.
        </p>

        {!isConfigured ? <SupabaseSetupGuide context="admin" /> : null}

        {errorMessage || authError ? (
          <div
            role="alert"
            className="mt-5 space-y-2 border border-charcoal bg-lime p-3 text-xs font-semibold text-charcoal"
          >
            <p>{errorMessage || authError}</p>
            {authError ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="cursor-pointer border border-charcoal bg-ivory px-2.5 py-1 font-mono text-[11px] uppercase hover:bg-charcoal hover:text-ivory"
              >
                Clear Session &amp; Retry
              </button>
            ) : null}
          </div>
        ) : null}

        {resetStatus ? (
          <div
            role="status"
            className="mt-5 border border-lime bg-charcoal p-3 text-xs font-medium text-lime"
          >
            {resetStatus}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="admin-email"
              className="block font-mono text-xs uppercase tracking-wider text-ivory"
            >
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@university.edu"
              className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-xs uppercase tracking-wider text-ivory"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-charcoal bg-ivory px-3.5 py-2.5 pr-10 text-sm text-charcoal focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-charcoal/70 hover:text-charcoal"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-ivory/90">
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(e) => setRememberSession(e.target.checked)}
                className="h-4 w-4 accent-[#D7FF64]"
              />
              <span>Remember session</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setForgotOpen((prev) => !prev)
                setResetEmail(email)
              }}
              className="cursor-pointer font-mono text-xs uppercase tracking-wider text-lime underline-offset-4 hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            disabled={submitting || isLoading || !isConfigured}
            className="w-full"
          >
            {submitting ? 'Verifying Privileges...' : 'Login to Admin Console'}
          </Button>
        </form>

        {forgotOpen ? (
          <form
            onSubmit={handleForgotSubmit}
            className="mt-5 space-y-3 border border-ivory/25 bg-charcoal/60 p-4"
          >
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-lime">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Admin Password Recovery</span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin@university.edu"
                className="flex-1 border border-charcoal bg-ivory px-3 py-2 text-xs text-charcoal"
              />
              <Button
                type="submit"
                variant="accent"
                size="sm"
                disabled={resetSubmitting || !isConfigured}
              >
                {resetSubmitting ? 'Sending...' : 'Send Link'}
              </Button>
            </div>
          </form>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-ivory/20 pt-4 text-xs text-ivory/75">
          <span>Admin roles cannot be self-assigned.</span>
          <Link to="/login" className="font-mono uppercase tracking-wider text-lime hover:underline">
            Student Login →
          </Link>
        </div>
      </Card>
    </section>
  )
}

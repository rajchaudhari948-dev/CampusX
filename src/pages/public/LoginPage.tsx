import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, KeyRound, Lock } from 'lucide-react'
import { SupabaseSetupGuide } from '@/components/auth'
import { Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const { user, error: authError, signInStudent, signOut, requestPasswordReset, isConfigured, isLoading } =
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
    fromPath && fromPath.startsWith('/student') ? fromPath : '/student/dashboard'

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMessage('Enter a valid college email address.')
      return
    }
    if (!password) {
      setErrorMessage('Enter your account password.')
      return
    }

    setSubmitting(true)
    try {
      await signInStudent({
        email: email.trim(),
        password,
        rememberSession,
      })
      navigate(redirectTarget, { replace: true })
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to sign in.')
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
      setErrorMessage('Enter your registered email address to receive a password reset link.')
      return
    }

    setResetSubmitting(true)
    try {
      await requestPasswordReset(targetEmail)
      setResetStatus(`Password reset link sent to ${targetEmail}. Check your inbox.`)
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to send password reset email.')
    } finally {
      setResetSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-lg px-4 py-12 sm:px-6 lg:py-16">
      <Card tone="white" className="border-2 border-charcoal">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal pb-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-forest">
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>STUDENT // LOGIN</span>
          </div>
          <Badge variant={isConfigured ? 'lime' : 'outline'}>
            {isConfigured ? 'SUPABASE AUTH' : 'SETUP REQUIRED'}
          </Badge>
        </div>

        <h1 className="mt-6 font-heading text-2xl font-bold text-charcoal sm:text-3xl">
          Student Portal Sign In
        </h1>
        <p className="mt-1 text-sm text-charcoal/75">
          Authenticate with your registered college email and password.
        </p>

        {!isConfigured ? <SupabaseSetupGuide context="student" /> : null}

        {errorMessage || authError ? (
          <div
            role="alert"
            className="mt-5 space-y-2 border border-charcoal bg-lime/50 p-3 text-xs font-semibold text-charcoal"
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
            className="mt-5 border border-charcoal bg-forest p-3 text-xs font-medium text-ivory"
          >
            {resetStatus}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="block font-mono text-xs uppercase tracking-wider text-charcoal"
            >
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@university.edu"
              className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block font-mono text-xs uppercase tracking-wider text-charcoal"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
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
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-charcoal">
              <input
                type="checkbox"
                checked={rememberSession}
                onChange={(e) => setRememberSession(e.target.checked)}
                className="h-4 w-4 accent-[#173B32]"
              />
              <span>Remember session</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setForgotOpen((prev) => !prev)
                setResetEmail(email)
              }}
              className="cursor-pointer font-mono text-xs uppercase tracking-wider text-forest underline-offset-4 hover:underline"
            >
              Forgot password?
            </button>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting || isLoading || !isConfigured}
            className="w-full"
          >
            {submitting ? 'Signing In...' : 'Login'}
          </Button>
        </form>

        {forgotOpen ? (
          <form
            onSubmit={handleForgotSubmit}
            className="mt-5 space-y-3 border border-charcoal bg-ivory p-4"
          >
            <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-forest">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Password Recovery</span>
            </div>
            <p className="text-xs text-charcoal/75">
              Enter your registered email and Supabase will send a secure recovery link.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="student@university.edu"
                className="flex-1 border border-charcoal bg-white px-3 py-2 text-xs text-charcoal"
              />
              <Button
                type="submit"
                variant="accent"
                size="sm"
                disabled={resetSubmitting || !isConfigured}
              >
                {resetSubmitting ? 'Sending...' : 'Send Reset Link'}
              </Button>
            </div>
          </form>
        ) : null}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-soft-grey pt-4 text-xs text-charcoal/75">
          <span>
            New student?{' '}
            <Link to="/register" className="font-semibold text-forest underline underline-offset-4">
              Create student account
            </Link>
          </span>
          <Link
            to="/admin/login"
            className="font-mono uppercase tracking-wider text-charcoal/80 hover:text-forest"
          >
            Admin Login →
          </Link>
        </div>
      </Card>
    </section>
  )
}

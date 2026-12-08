import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, UserPlus } from 'lucide-react'
import { SupabaseSetupGuide } from '@/components/auth'
import { Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks'

const YEAR_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
] as const

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterPage() {
  const { user, registerStudent, isConfigured, isLoading } = useAuth()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [department, setDepartment] = useState('')
  const [yearOfStudy, setYearOfStudy] = useState<string>(YEAR_OPTIONS[0])
  const [studentId, setStudentId] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (!isLoading && user) {
    return (
      <Navigate
        to={user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard'}
        replace
      />
    )
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMessage('Enter your full name (at least 2 characters).')
      return
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMessage('Enter a valid college email address.')
      return
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMessage('Password and Confirm Password do not match.')
      return
    }
    if (!department.trim()) {
      setErrorMessage('Enter your academic department.')
      return
    }
    if (!yearOfStudy.trim()) {
      setErrorMessage('Select your year of study.')
      return
    }
    if (!studentId.trim()) {
      setErrorMessage('Enter your university Student ID.')
      return
    }

    setSubmitting(true)
    try {
      const result = await registerStudent({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        department: department.trim(),
        yearOfStudy: yearOfStudy.trim(),
        studentId: studentId.trim(),
      })

      if (result.requiresEmailVerification) {
        setSuccessMessage(
          'Student account created. Check your college email inbox to verify your account before signing in.',
        )
        setPassword('')
        setConfirmPassword('')
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to complete registration.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:py-16">
      <Card tone="white" className="border-2 border-charcoal">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal pb-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-forest">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>STUDENT // REGISTRATION</span>
          </div>
          <Badge variant={isConfigured ? 'lime' : 'outline'}>
            {isConfigured ? 'SUPABASE AUTH' : 'SETUP REQUIRED'}
          </Badge>
        </div>

        <h1 className="mt-6 font-heading text-2xl font-bold text-charcoal sm:text-3xl">
          Create Student Account
        </h1>
        <p className="mt-1 text-sm text-charcoal/75">
          Register your verified campus student identity. All self-registrations are provisioned
          strictly with the <code>student</code> role.
        </p>

        {!isConfigured ? <SupabaseSetupGuide context="register" /> : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mt-5 border border-charcoal bg-lime/50 p-3 text-xs font-semibold text-charcoal"
          >
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 border border-charcoal bg-forest p-4 text-xs font-medium text-ivory"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
            <div className="space-y-1">
              <p>{successMessage}</p>
              <Link
                to="/login"
                className="inline-block font-mono uppercase tracking-wider text-lime underline underline-offset-4"
              >
                Proceed to Student Login →
              </Link>
            </div>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-fullname"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Full Name *
              </label>
              <input
                id="reg-fullname"
                type="text"
                autoComplete="name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Aarav Sharma"
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                College Email *
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label
                htmlFor="reg-student-id"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Student ID *
              </label>
              <input
                id="reg-student-id"
                type="text"
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="CX2026-041"
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div className="sm:col-span-1">
              <label
                htmlFor="reg-department"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Department *
              </label>
              <input
                id="reg-department"
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science"
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div className="sm:col-span-1">
              <label
                htmlFor="reg-year"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Year of Study *
              </label>
              <select
                id="reg-year"
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(e.target.value)}
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              >
                {YEAR_OPTIONS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="reg-password"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Password (Min. 8 Chars) *
              </label>
              <div className="relative mt-1.5">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  minLength={8}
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

            <div>
              <label
                htmlFor="reg-confirm-password"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Confirm Password *
              </label>
              <input
                id="reg-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            disabled={submitting || isLoading || !isConfigured}
            className="w-full"
          >
            {submitting ? 'Creating Student Account...' : 'Create Student Account'}
          </Button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-soft-grey pt-4 text-xs text-charcoal/75">
          <span>
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-forest underline underline-offset-4">
              Student Login
            </Link>
          </span>
          <Link
            to="/admin/login"
            className="font-mono uppercase tracking-wider text-charcoal/75 hover:text-forest"
          >
            Admin Portal →
          </Link>
        </div>
      </Card>
    </section>
  )
}

import { useState, type FormEvent } from 'react'
import { CheckCircle2, UserCog } from 'lucide-react'
import { Badge, Button, Card, SectionHeader } from '@/components/ui'
import { useAuth } from '@/hooks'
import type { UpdateProfileInput, UserProfile } from '@/types'

const YEAR_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
] as const

interface ProfileFormProps {
  user: UserProfile | null
  onSave: (input: UpdateProfileInput) => Promise<UserProfile>
}

function ProfileForm({ user, onSave }: ProfileFormProps) {
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [department, setDepartment] = useState(user?.department ?? '')
  const [yearOfStudy, setYearOfStudy] = useState(user?.yearOfStudy ?? YEAR_OPTIONS[0])
  const [studentId, setStudentId] = useState(user?.studentId ?? '')
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMessage('Full Name must be at least 2 characters.')
      return
    }
    if (!department.trim()) {
      setErrorMessage('Department cannot be empty.')
      return
    }
    if (!studentId.trim()) {
      setErrorMessage('Student ID cannot be empty.')
      return
    }

    setSaving(true)
    try {
      await onSave({
        fullName: fullName.trim(),
        department: department.trim(),
        yearOfStudy: yearOfStudy.trim(),
        studentId: studentId.trim(),
      })
      setSuccessMessage('Student profile updated in Supabase.')
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {errorMessage ? (
        <div role="alert" className="border border-charcoal bg-lime/50 p-4 text-sm text-charcoal">
          {errorMessage}
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 border border-charcoal bg-forest p-4 text-sm text-ivory"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      ) : null}

      <Card tone="white" className="max-w-2xl border-2 border-charcoal">
        <div className="flex items-center gap-2 border-b border-charcoal pb-3 font-mono text-xs uppercase tracking-widest text-forest">
          <UserCog className="h-4 w-4" aria-hidden="true" />
          <span>EDIT PROFILE RECORD</span>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Full Name *
              </label>
              <input
                id="profile-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal/70"
              >
                College Email (Read-only)
              </label>
              <input
                id="profile-email"
                type="email"
                disabled
                value={user?.email ?? ''}
                className="mt-1.5 w-full border border-soft-grey bg-soft-grey/40 px-3.5 py-2.5 text-sm text-charcoal/70"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="profile-id"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Student ID *
              </label>
              <input
                id="profile-id"
                type="text"
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="profile-dept"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Department *
              </label>
              <input
                id="profile-dept"
                type="text"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1.5 w-full border border-charcoal bg-ivory px-3.5 py-2.5 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="profile-year"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Year of Study *
              </label>
              <select
                id="profile-year"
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

          <div className="pt-2">
            <Button type="submit" variant="primary" size="md" disabled={saving}>
              {saving ? 'Saving Profile...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}

export default function StudentProfilePage() {
  const { user, updateProfile } = useAuth()

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="06 // STUDENT PROFILE"
        title="Profile & Academic Identity"
        description="Update your student profile stored in Supabase. Role and account email remain protected by database policies."
        action={<Badge variant="lime">{user?.role.toUpperCase() ?? 'STUDENT'}</Badge>}
      />

      <ProfileForm key={user?.id ?? 'anon'} user={user} onSave={updateProfile} />
    </div>
  )
}

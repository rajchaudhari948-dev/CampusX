import { useEffect, useState, type FormEvent } from 'react'
import { CalendarPlus, CheckCircle2, ExternalLink, Pencil, Trash2 } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingState,
  PaginationControls,
  SectionHeader,
} from '@/components/ui'
import { useAuth } from '@/hooks'
import { opportunitiesService } from '@/services'
import { DEFAULT_PAGE_SIZE, type Opportunity, type OpportunityCategory } from '@/types'
import { parseSafeHttpsUrl } from '@/utils'

const CATEGORY_CHOICES: Array<{ label: string; value: OpportunityCategory }> = [
  { label: 'Hackathon', value: 'hackathon' },
  { label: 'Internship', value: 'internship' },
  { label: 'Workshop', value: 'workshop' },
  { label: 'College Event', value: 'club_event' },
  { label: 'Research', value: 'research' },
  { label: 'Scholarship', value: 'scholarship' },
]

export default function AdminEventsPage() {
  const { user } = useAuth()
  const [items, setItems] = useState<Opportunity[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [organization, setOrganization] = useState('')
  const [category, setCategory] = useState<OpportunityCategory>('hackathon')
  const [deadline, setDeadline] = useState('')
  const [location, setLocation] = useState('')
  const [summary, setSummary] = useState('')
  const [applyUrl, setApplyUrl] = useState('')
  const [isPublished, setIsPublished] = useState(true)

  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await opportunitiesService.listAllOpportunities({ page, pageSize })
        if (!cancelled) {
          setItems(res.items)
          setTotalCount(res.totalCount)
          setTotalPages(res.totalPages)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load events & opportunities.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [page, pageSize, reloadKey])

  const resetForm = () => {
    setEditingId(null)
    setTitle('')
    setOrganization('')
    setCategory('hackathon')
    setDeadline('')
    setLocation('')
    setSummary('')
    setApplyUrl('')
    setIsPublished(true)
  }

  const handleStartEdit = (item: Opportunity) => {
    setEditingId(item.id)
    setTitle(item.title)
    setOrganization(item.organization)
    setCategory(item.category)
    setDeadline(item.deadline.slice(0, 10))
    setLocation(item.location)
    setSummary(item.summary)
    setApplyUrl(item.applyUrl ?? '')
    setIsPublished(item.isPublished)
    setNotice(null)
    setError(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setNotice(null)

    if (!user) {
      setError('Administrator session is required.')
      return
    }
    if (!title.trim() || !organization.trim() || !deadline || !location.trim() || !summary.trim()) {
      setError('Fill in title, organization, deadline, location, and summary.')
      return
    }

    const trimmedUrl = applyUrl.trim()
    let validatedUrl = ''
    if (trimmedUrl) {
      const safe = parseSafeHttpsUrl(trimmedUrl)
      if (!safe) {
        setError(
          'Registration URL must use https:// (unsafe protocols like http://, javascript:, or data: are rejected).',
        )
        return
      }
      validatedUrl = safe
    }

    setSubmitting(true)
    try {
      const isoDeadline = new Date(`${deadline}T23:59:00.000Z`).toISOString()

      if (editingId) {
        const updated = await opportunitiesService.updateOpportunity(editingId, {
          title,
          organization,
          category,
          deadline: isoDeadline,
          location,
          summary,
          applyUrl: validatedUrl,
          isPublished,
        })
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
        setNotice('Event / opportunity updated in Supabase.')
      } else {
        await opportunitiesService.createOpportunity(user.id, {
          title,
          organization,
          category,
          deadline: isoDeadline,
          location,
          summary,
          applyUrl: validatedUrl,
          isPublished,
        })
        setPage(1)
        setReloadKey((k) => k + 1)
        setNotice('Event / opportunity published to Supabase.')
      }
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    setError(null)
    setNotice(null)
    try {
      await opportunitiesService.deleteOpportunity(id)
      if (editingId === id) resetForm()
      setReloadKey((k) => k + 1)
      setNotice('Event / opportunity deleted.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleTogglePublish = async (item: Opportunity) => {
    setError(null)
    try {
      const updated = await opportunitiesService.updateOpportunity(item.id, {
        isPublished: !item.isPublished,
      })
      setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to toggle publication state.')
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="05 // EVENT & OPPORTUNITY MANAGEMENT"
        title="Campus Events & Opportunities"
        description="Create, edit, publish, or remove hackathons, workshops, internships, and college events."
      />

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/50 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-center gap-2 border border-charcoal bg-forest p-4 text-sm text-ivory"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card tone="white" className="border-2 border-charcoal lg:col-span-5">
          <div className="flex items-center justify-between border-b border-charcoal pb-3">
            <h2 className="font-heading text-lg font-bold text-charcoal">
              {editingId ? 'Edit Event / Opportunity' : 'Create Event / Opportunity'}
            </h2>
            {editingId ? (
              <button
                type="button"
                onClick={resetForm}
                className="cursor-pointer font-mono text-xs uppercase text-forest underline"
              >
                Cancel edit
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5" noValidate>
            <div>
              <label
                htmlFor="evt-title"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Title *
              </label>
              <input
                id="evt-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="CampusX Autumn Hackathon"
                className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="evt-org"
                  className="block font-mono text-xs uppercase tracking-wider text-charcoal"
                >
                  Organization *
                </label>
                <input
                  id="evt-org"
                  type="text"
                  required
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="ACM Student Chapter"
                  className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-cat"
                  className="block font-mono text-xs uppercase tracking-wider text-charcoal"
                >
                  Category *
                </label>
                <select
                  id="evt-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as OpportunityCategory)}
                  className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal"
                >
                  {CATEGORY_CHOICES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="evt-deadline"
                  className="block font-mono text-xs uppercase tracking-wider text-charcoal"
                >
                  Date / Deadline *
                </label>
                <input
                  id="evt-deadline"
                  type="date"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal"
                />
              </div>

              <div>
                <label
                  htmlFor="evt-loc"
                  className="block font-mono text-xs uppercase tracking-wider text-charcoal"
                >
                  Location *
                </label>
                <input
                  id="evt-loc"
                  type="text"
                  required
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Innovation Hall B"
                  className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="evt-url"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Registration URL (HTTPS only, Optional)
              </label>
              <input
                id="evt-url"
                type="url"
                value={applyUrl}
                onChange={(e) => setApplyUrl(e.target.value)}
                placeholder="https://campus.edu/events/register"
                className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="evt-summary"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Summary *
              </label>
              <textarea
                id="evt-summary"
                rows={3}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe eligibility, schedule, and key details..."
                className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-charcoal">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="h-4 w-4 accent-[#173B32]"
              />
              <span>Publish immediately to Student Opportunities</span>
            </label>

            <Button type="submit" variant="primary" size="md" disabled={submitting} className="w-full">
              {submitting
                ? 'Saving...'
                : editingId
                  ? 'Save Event Changes'
                  : 'Create & Publish Event'}
            </Button>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          {loading ? (
            <LoadingState label="Loading published events & opportunities..." />
          ) : items.length === 0 ? (
            <EmptyState
              icon={CalendarPlus}
              code="NO_EVENTS"
              title="No events or opportunities created yet"
              description="Use the creation form to publish hackathons, workshops, internships, or campus events."
            />
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const safeApplyUrl = parseSafeHttpsUrl(item.applyUrl)
                return (
                  <Card key={item.id} tone="white" className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-soft-grey pb-2.5">
                      <div className="flex items-center gap-2">
                        <Badge variant="forest">{item.category.replace('_', ' ')}</Badge>
                        <Badge variant={item.isPublished ? 'lime' : 'outline'}>
                          {item.isPublished ? 'PUBLISHED' : 'DRAFT'}
                        </Badge>
                      </div>
                      <span className="font-mono text-xs text-charcoal/70">
                        {new Date(item.deadline).toLocaleDateString()}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-heading text-base font-bold text-charcoal">
                        {item.title}
                      </h3>
                      <p className="font-mono text-xs text-forest">
                        {item.organization} · {item.location}
                      </p>
                      <p className="mt-1 text-sm text-charcoal/75">{item.summary}</p>
                      {safeApplyUrl ? (
                        <a
                          href={safeApplyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-forest underline underline-offset-4"
                        >
                          <span>{safeApplyUrl}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-soft-grey pt-3">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(item)}
                        className="inline-flex cursor-pointer items-center gap-1.5 border border-charcoal px-3 py-1.5 font-mono text-xs uppercase text-charcoal hover:bg-charcoal hover:text-ivory"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(item)}
                        className="cursor-pointer border border-charcoal bg-ivory px-3 py-1.5 font-mono text-xs uppercase text-charcoal hover:bg-lime"
                      >
                        {item.isPublished ? 'Unpublish' : 'Publish'}
                      </button>

                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => void handleDelete(item.id)}
                        className="ml-auto inline-flex cursor-pointer items-center gap-1.5 border border-charcoal px-3 py-1.5 font-mono text-xs uppercase text-charcoal hover:bg-charcoal hover:text-lime disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{deletingId === item.id ? 'Deleting...' : 'Delete'}</span>
                      </button>
                    </div>
                  </Card>
                )
              })}

              <PaginationControls
                page={page}
                pageSize={pageSize}
                totalCount={totalCount}
                totalPages={totalPages}
                isLoading={loading}
                onPageChange={(next) => {
                  setLoading(true)
                  setPage(next)
                }}
                onPageSizeChange={(size) => {
                  setLoading(true)
                  setPageSize(size)
                  setPage(1)
                }}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

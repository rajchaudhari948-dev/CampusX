import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { CheckCircle2, Cpu, FileWarning, ImagePlus, Trash2 } from 'lucide-react'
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
import { aiCampusService, complaintsService } from '@/services'
import {
  DEFAULT_PAGE_SIZE,
  type Complaint,
  type ComplaintCategory,
  type ComplaintPriority,
  type ComplaintStatus,
} from '@/types'

const CAMPUS_LOCATIONS = [
  'Academic Block A',
  'Academic Block B',
  'Central Library',
  'Innovation & AI Labs',
  'North Hostel Quad',
  'South Hostel Quad',
  'Student Dining Hall',
  'Sports Complex',
  'Other Campus Location',
] as const

const STATUS_FILTERS: Array<'all' | ComplaintStatus> = [
  'all',
  'open',
  'in_review',
  'escalated',
  'resolved',
]

export default function StudentComplaintsPage() {
  const { user, isConfigured } = useAuth()
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [aiStatusNote, setAiStatusNote] = useState<string | null>(null)
  const [analyzingId, setAnalyzingId] = useState<string | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState<ComplaintCategory>('infrastructure')
  const [priority, setPriority] = useState<ComplaintPriority>('medium')
  const [selectedLocation, setSelectedLocation] = useState<string>(CAMPUS_LOCATIONS[0])
  const [customLocation, setCustomLocation] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const userId = user?.id

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await complaintsService.listStudentComplaints({
          studentId: userId,
          page,
          pageSize,
          status: statusFilter,
        })
        if (!cancelled) {
          setComplaints(res.items)
          setTotalCount(res.totalCount)
          setTotalPages(res.totalPages)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load complaints.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [userId, page, pageSize, statusFilter, reloadKey])

  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl)
    }
  }, [imagePreviewUrl])

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl)

    if (!file) {
      setImageFile(null)
      setImagePreviewUrl(null)
      return
    }
    setImageFile(file)
    setImagePreviewUrl(URL.createObjectURL(file))
  }

  const clearImage = () => {
    if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl)
    setImageFile(null)
    setImagePreviewUrl(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setSuccessMessage(null)
    setAiStatusNote(null)

    if (!user) {
      setError('Sign in with an authenticated student account to submit a complaint.')
      return
    }

    if (!title.trim() || !description.trim()) {
      setError('Provide both a complaint subject and description.')
      return
    }

    const resolvedLocation =
      selectedLocation === 'Other Campus Location'
        ? customLocation.trim() || 'Campus Grounds'
        : selectedLocation

    setSubmitting(true)
    try {
      const created = await complaintsService.createComplaint(user.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        locationLabel: resolvedLocation,
        imageFile,
      })
      setTitle('')
      setDescription('')
      setCustomLocation('')
      clearImage()
      setPage(1)
      setReloadKey((k) => k + 1)
      setSuccessMessage('Complaint ticket submitted and queued for administration review.')

      // Trigger AI classification asynchronously without blocking ticket submission
      setAnalyzingId(created.id)
      try {
        const { analysis } = await aiCampusService.classifyComplaint(created.id)
        setComplaints((prev) =>
          prev.map((c) => (c.id === created.id ? { ...c, aiAnalysis: analysis } : c)),
        )
        setAiStatusNote(
          `AI triage completed: ${analysis.severity} severity · recommended ${analysis.recommendedDepartment}.`,
        )
      } catch (aiErr) {
        setAiStatusNote(
          `Ticket saved, but AI classification did not run: ${aiErr instanceof Error ? aiErr.message : 'AI endpoint unavailable.'}`,
        )
      } finally {
        setAnalyzingId(null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit complaint.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="03 // CAMPUS COMPLAINTS"
        title="Grievance Desk & Status Tracker"
        description="Submit campus issues with category, location, and optional image evidence, and track AI triage and official resolution milestones."
      />

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/50 p-4 text-sm text-charcoal">
          {error}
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

      {aiStatusNote ? (
        <div
          role="status"
          className="flex items-center gap-2 border border-charcoal bg-ivory p-3.5 font-mono text-xs text-charcoal"
        >
          <Cpu className="h-4 w-4 shrink-0 text-forest" aria-hidden="true" />
          <span>{aiStatusNote}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        <Card tone="white" className="lg:col-span-5">
          <h2 className="font-heading text-lg font-bold text-charcoal">Submit Complaint</h2>
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="comp-title"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Subject *
              </label>
              <input
                id="comp-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Lab 3 projector failure"
                className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="comp-category"
                  className="block font-mono text-xs uppercase tracking-wider text-charcoal"
                >
                  Category *
                </label>
                <select
                  id="comp-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                  className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal"
                >
                  <option value="infrastructure">Infrastructure</option>
                  <option value="hostel">Hostel</option>
                  <option value="academics">Academics</option>
                  <option value="it_network">IT &amp; Network</option>
                  <option value="safety">Safety</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="comp-priority"
                  className="block font-mono text-xs uppercase tracking-wider text-charcoal"
                >
                  Priority *
                </label>
                <select
                  id="comp-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                  className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="comp-location"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Location *
              </label>
              <select
                id="comp-location"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal"
              >
                {CAMPUS_LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {selectedLocation === 'Other Campus Location' ? (
              <div>
                <label
                  htmlFor="comp-custom-loc"
                  className="block font-mono text-xs uppercase tracking-wider text-charcoal"
                >
                  Specify Location
                </label>
                <input
                  id="comp-custom-loc"
                  type="text"
                  value={customLocation}
                  onChange={(e) => setCustomLocation(e.target.value)}
                  placeholder="Building / Room / Floor"
                  className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal focus:bg-white"
                />
              </div>
            ) : null}

            <div>
              <label
                htmlFor="comp-desc"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Description *
              </label>
              <textarea
                id="comp-desc"
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue and impact clearly..."
                className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-sm text-charcoal focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="comp-image"
                className="block font-mono text-xs uppercase tracking-wider text-charcoal"
              >
                Optional Image Evidence (Max 5 MB)
              </label>
              <div className="mt-1 flex items-center gap-2">
                <label
                  htmlFor="comp-image"
                  className="inline-flex cursor-pointer items-center gap-2 border border-charcoal bg-ivory px-3 py-2 font-mono text-xs uppercase tracking-wider text-charcoal hover:bg-soft-grey/60"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  <span>{imageFile ? 'Change Image' : 'Attach Image'}</span>
                </label>
                <input
                  id="comp-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleImageChange}
                  className="sr-only"
                />
                {imageFile ? (
                  <button
                    type="button"
                    onClick={clearImage}
                    className="inline-flex cursor-pointer items-center gap-1 border border-charcoal px-2.5 py-2 font-mono text-xs text-charcoal hover:bg-charcoal hover:text-ivory"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                ) : null}
              </div>

              {imagePreviewUrl ? (
                <div className="mt-2 border border-charcoal bg-ivory p-2">
                  <img
                    src={imagePreviewUrl}
                    alt="Complaint attachment preview"
                    className="max-h-40 w-full object-cover"
                  />
                </div>
              ) : null}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={submitting || !isConfigured || !user}
              className="w-full"
            >
              {submitting ? 'Submitting Ticket...' : 'Submit Complaint'}
            </Button>
          </form>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setLoading(true)
                  setStatusFilter(st)
                  setPage(1)
                }}
                className={[
                  'cursor-pointer border border-charcoal px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors',
                  statusFilter === st
                    ? 'bg-lime font-semibold text-charcoal'
                    : 'bg-white/75 text-charcoal hover:bg-forest hover:text-ivory',
                ].join(' ')}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>

          {loading ? (
            <LoadingState label="Loading complaint history..." />
          ) : complaints.length === 0 ? (
            <EmptyState
              icon={FileWarning}
              code="NO_TICKETS"
              title="No complaints in this view"
              description={
                statusFilter === 'all'
                  ? 'You have not submitted any complaints yet. Use the form on the left to file your first ticket.'
                  : 'No tickets match the selected status filter.'
              }
            />
          ) : (
            <div className="space-y-4">
              {complaints.map((item) => (
                <Card key={item.id} tone="white" className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-soft-grey pb-3">
                    <span className="font-mono text-xs uppercase text-forest">
                      {item.category.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{item.priority}</Badge>
                      <Badge variant={item.status === 'resolved' ? 'lime' : 'forest'}>
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </div>

                  <div>
                    <h3 className="font-heading text-base font-bold text-charcoal">{item.title}</h3>
                    <p className="mt-1 text-sm text-charcoal/80">{item.description}</p>
                  </div>

                  {item.imageUrl ? (
                    <a
                      href={item.imageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block border border-charcoal bg-ivory p-1.5"
                    >
                      <img
                        src={item.imageUrl}
                        alt={`Attachment for ${item.title}`}
                        loading="lazy"
                        className="max-h-48 w-full object-cover"
                      />
                    </a>
                  ) : null}

                  {analyzingId === item.id ? (
                    <div className="border border-dashed border-forest bg-ivory px-3 py-2 font-mono text-[11px] uppercase text-forest">
                      AI CAMPUS BRAIN: Analyzing severity &amp; routing...
                    </div>
                  ) : item.aiAnalysis ? (
                    <div className="border border-charcoal bg-ivory p-3 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-forest">
                          <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                          AI Triage Recommendation
                        </span>
                        <div className="flex items-center gap-1.5">
                          {item.aiAnalysis.severity ? (
                            <Badge variant={item.aiAnalysis.severity === 'Critical' ? 'lime' : 'forest'}>
                              {item.aiAnalysis.severity}
                            </Badge>
                          ) : null}
                          <Badge variant="outline">
                            {item.aiAnalysis.adminReviewStatus.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                      <p className="font-mono text-[11px] text-charcoal/85">
                        DEPT: {item.aiAnalysis.recommendedDepartment || 'Pending'} · URGENCY:{' '}
                        {item.aiAnalysis.urgency || 'Routine'}
                      </p>
                      {item.aiAnalysis.suggestedAction ? (
                        <p className="text-xs text-charcoal/80">{item.aiAnalysis.suggestedAction}</p>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="grid grid-cols-3 gap-1.5 pt-1 font-mono text-[10px] uppercase">
                    <div className="border border-charcoal bg-forest px-2 py-1 text-center text-ivory">
                      1. Submitted
                    </div>
                    <div
                      className={[
                        'border border-charcoal px-2 py-1 text-center',
                        item.status === 'in_review' ||
                        item.status === 'escalated' ||
                        item.status === 'resolved'
                          ? 'bg-forest text-ivory'
                          : 'bg-ivory text-charcoal/60',
                      ].join(' ')}
                    >
                      2. {item.status === 'escalated' ? 'Escalated' : 'In Review'}
                    </div>
                    <div
                      className={[
                        'border border-charcoal px-2 py-1 text-center',
                        item.status === 'resolved'
                          ? 'bg-lime font-bold text-charcoal'
                          : 'bg-ivory text-charcoal/60',
                      ].join(' ')}
                    >
                      3. Resolved
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-soft-grey pt-2 font-mono text-[11px] text-charcoal/70">
                    <span>LOC: {item.locationLabel || 'General Campus'}</span>
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>

                  {item.adminNotes ? (
                    <div className="border-l-2 border-forest bg-ivory p-2.5 text-xs text-charcoal">
                      <span className="font-mono text-[10px] font-bold uppercase text-forest">
                        Admin Note:{' '}
                      </span>
                      {item.adminNotes}
                    </div>
                  ) : null}
                </Card>
              ))}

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

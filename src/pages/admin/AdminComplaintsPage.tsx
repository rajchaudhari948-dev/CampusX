import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CheckCircle2, Cpu, FileWarning, GitMerge, Search } from 'lucide-react'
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
  type ComplaintAiAnalysis,
  type ComplaintAiReviewStatus,
  type ComplaintCategory,
  type ComplaintPriority,
  type ComplaintStatus,
} from '@/types'

const STATUS_OPTIONS: Array<'all' | ComplaintStatus> = [
  'all',
  'open',
  'in_review',
  'escalated',
  'resolved',
]

const CATEGORY_OPTIONS: Array<'all' | ComplaintCategory> = [
  'all',
  'infrastructure',
  'hostel',
  'academics',
  'it_network',
  'safety',
  'other',
]

const PRIORITY_OPTIONS: Array<'all' | ComplaintPriority> = [
  'all',
  'urgent',
  'high',
  'medium',
  'low',
]

function mapSeverityToPriority(severity?: ComplaintAiAnalysis['severity']): ComplaintPriority {
  if (severity === 'Critical') return 'urgent'
  if (severity === 'High') return 'high'
  if (severity === 'Medium') return 'medium'
  return 'low'
}

export default function AdminComplaintsPage() {
  const { isConfigured } = useAuth()
  const [complaints, setComplaints] = useState<Complaint[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<'all' | ComplaintCategory>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | ComplaintPriority>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all')

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)

  const [editStatus, setEditStatus] = useState<ComplaintStatus>('open')
  const [editPriority, setEditPriority] = useState<ComplaintPriority>('medium')
  const [editDepartment, setEditDepartment] = useState('')
  const [editNotes, setEditNotes] = useState('')

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await complaintsService.listAllComplaints({
          page,
          pageSize,
          status: statusFilter,
          category: categoryFilter,
          priority: priorityFilter,
          search: debouncedSearch,
        })
        if (!cancelled) {
          setComplaints(res.items)
          setTotalCount(res.totalCount)
          setTotalPages(res.totalPages)
          if (res.items.length > 0) {
            const first = res.items[0]
            setSelectedId(first.id)
            setEditStatus(first.status)
            setEditPriority(first.priority)
            setEditDepartment(first.assignedDepartment ?? '')
            setEditNotes(first.adminNotes ?? '')
          } else {
            setSelectedId(null)
          }
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load complaints queue.')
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
  }, [page, pageSize, statusFilter, categoryFilter, priorityFilter, debouncedSearch])

  const selectedComplaint = useMemo(
    () => complaints.find((c) => c.id === selectedId) ?? null,
    [complaints, selectedId],
  )

  const handleSelectTicket = (item: Complaint) => {
    setSelectedId(item.id)
    setEditStatus(item.status)
    setEditPriority(item.priority)
    setEditDepartment(item.assignedDepartment ?? '')
    setEditNotes(item.adminNotes ?? '')
    setSaveNotice(null)
    setAiError(null)
  }

  const handleSaveChanges = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedComplaint) return

    setSaving(true)
    setError(null)
    setSaveNotice(null)

    try {
      const updated = await complaintsService.updateComplaint(selectedComplaint.id, {
        status: editStatus,
        priority: editPriority,
        assignedDepartment: editDepartment,
        adminNotes: editNotes,
      })
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === updated.id ? { ...updated, aiAnalysis: c.aiAnalysis } : c,
        ),
      )
      setSaveNotice('Complaint record updated in Supabase.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update complaint.')
    } finally {
      setSaving(false)
    }
  }

  const handleRunAiAnalysis = async () => {
    if (!selectedComplaint) return
    setAiLoading(true)
    setAiError(null)
    try {
      const { analysis } = await aiCampusService.classifyComplaint(selectedComplaint.id)
      setComplaints((prev) =>
        prev.map((c) => (c.id === selectedComplaint.id ? { ...c, aiAnalysis: analysis } : c)),
      )
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI analysis failed.')
    } finally {
      setAiLoading(false)
    }
  }

  const handleAiReviewAction = async (reviewStatus: ComplaintAiReviewStatus) => {
    if (!selectedComplaint?.aiAnalysis) return
    setAiError(null)

    if (reviewStatus === 'accepted') {
      if (selectedComplaint.aiAnalysis.recommendedDepartment) {
        setEditDepartment(selectedComplaint.aiAnalysis.recommendedDepartment)
      }
      if (selectedComplaint.aiAnalysis.severity) {
        setEditPriority(mapSeverityToPriority(selectedComplaint.aiAnalysis.severity))
      }
    }

    try {
      await aiCampusService.updateReviewStatus(selectedComplaint.id, reviewStatus)
      setComplaints((prev) =>
        prev.map((c) =>
          c.id === selectedComplaint.id && c.aiAnalysis
            ? {
                ...c,
                aiAnalysis: { ...c.aiAnalysis, adminReviewStatus: reviewStatus },
              }
            : c,
        ),
      )
      setSaveNotice(
        reviewStatus === 'accepted'
          ? 'AI recommendation staged in editor. Click "Update Complaint" to commit official changes.'
          : `AI recommendation marked as ${reviewStatus}.`,
      )
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Unable to save AI review decision.',
      )
    }
  }

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="02 // COMPLAINT MANAGEMENT"
        title="Admin Triage Queue"
        description="Server-filtered campus tickets with AI severity classification, duplicate candidate detection, and manual admin approval."
        action={<Badge variant="lime">{totalCount} MATCHING</Badge>}
      />

      <Card tone="white" className="space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal/60"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, location, or description..."
              aria-label="Search complaints"
              className="w-full border border-charcoal bg-ivory py-2 pr-3 pl-9 text-xs text-charcoal"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setLoading(true)
              setCategoryFilter(e.target.value as 'all' | ComplaintCategory)
              setPage(1)
            }}
            className="border border-charcoal bg-ivory px-3 py-2 text-xs text-charcoal"
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat === 'all' ? 'All' : cat.replace('_', ' ')}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => {
              setLoading(true)
              setPriorityFilter(e.target.value as 'all' | ComplaintPriority)
              setPage(1)
            }}
            className="border border-charcoal bg-ivory px-3 py-2 text-xs text-charcoal"
          >
            {PRIORITY_OPTIONS.map((pri) => (
              <option key={pri} value={pri}>
                Priority: {pri === 'all' ? 'All' : pri}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => {
                setLoading(true)
                setStatusFilter(status)
                setPage(1)
              }}
              className={[
                'cursor-pointer border border-charcoal px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors',
                statusFilter === status
                  ? 'bg-lime font-semibold text-charcoal'
                  : 'bg-ivory text-charcoal hover:bg-forest hover:text-ivory',
              ].join(' ')}
            >
              {status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </Card>

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/50 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      {loading ? (
        <LoadingState label="Loading campus complaints queue..." />
      ) : complaints.length === 0 ? (
        <EmptyState
          icon={FileWarning}
          code="QUEUE_EMPTY"
          title="No matching complaints"
          description={
            isConfigured
              ? 'No complaints match the active category, priority, or status filters.'
              : 'Configure Supabase environment variables to load live campus complaints.'
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="space-y-3">
              {complaints.map((item) => {
                const isSelected = item.id === selectedComplaint?.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTicket(item)}
                    className="w-full cursor-pointer text-left"
                  >
                    <Card
                      tone={isSelected ? 'ivory' : 'white'}
                      className={isSelected ? 'border-2 border-forest' : ''}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-soft-grey pb-2">
                        <span className="font-mono text-[11px] uppercase text-forest">
                          {item.category.replace('_', ' ')}
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.aiAnalysis?.potentialDuplicates.length ? (
                            <Badge variant="lime">
                              <GitMerge className="h-3 w-3" aria-hidden="true" />
                              <span>{item.aiAnalysis.potentialDuplicates.length} DUP</span>
                            </Badge>
                          ) : null}
                          <Badge variant="outline">{item.priority}</Badge>
                          <Badge variant={item.status === 'resolved' ? 'lime' : 'forest'}>
                            {item.status.replace('_', ' ')}
                          </Badge>
                        </div>
                      </div>
                      <h2 className="mt-2 font-heading text-base font-bold text-charcoal">
                        {item.title}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs text-charcoal/75">
                        {item.description}
                      </p>
                      <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-charcoal/65">
                        <span>{item.locationLabel || 'General Campus'}</span>
                        <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      </div>
                    </Card>
                  </button>
                )
              })}
            </div>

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

          <div className="lg:col-span-5">
            {selectedComplaint ? (
              <Card tone="white" className="sticky top-24 border-2 border-charcoal space-y-5">
                <div className="flex items-center justify-between border-b border-charcoal pb-3">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-forest">
                    TICKET INSPECTOR
                  </span>
                  <Badge variant="neutral">
                    {selectedComplaint.id.slice(0, 8).toUpperCase()}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <h3 className="font-heading text-lg font-bold text-charcoal">
                    {selectedComplaint.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-charcoal/85">
                    {selectedComplaint.description}
                  </p>
                  <p className="font-mono text-xs text-forest">
                    LOC: {selectedComplaint.locationLabel || 'General Campus'}
                  </p>
                </div>

                {selectedComplaint.imageUrl ? (
                  <a
                    href={selectedComplaint.imageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block border border-charcoal bg-ivory p-1.5"
                  >
                    <img
                      src={selectedComplaint.imageUrl}
                      alt={`Attachment for ${selectedComplaint.title}`}
                      className="max-h-48 w-full object-cover"
                    />
                  </a>
                ) : null}

                {/* AI Campus Brain Triage & Duplicate Detection Panel */}
                <div className="border border-charcoal bg-ivory p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal/20 pb-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-forest">
                      <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>AI Campus Brain</span>
                    </span>
                    <Button
                      type="button"
                      variant="accent"
                      size="sm"
                      disabled={aiLoading}
                      onClick={() => void handleRunAiAnalysis()}
                    >
                      {aiLoading
                        ? 'Analyzing...'
                        : selectedComplaint.aiAnalysis
                          ? 'Re-run AI'
                          : 'Run AI Triage'}
                    </Button>
                  </div>

                  {aiError ? (
                    <div
                      role="alert"
                      className="border border-charcoal bg-lime/60 p-2.5 text-xs text-charcoal"
                    >
                      {aiError}
                    </div>
                  ) : null}

                  {selectedComplaint.aiAnalysis ? (
                    <div className="space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {selectedComplaint.aiAnalysis.severity ? (
                          <Badge
                            variant={
                              selectedComplaint.aiAnalysis.severity === 'Critical'
                                ? 'lime'
                                : 'forest'
                            }
                          >
                            SEVERITY: {selectedComplaint.aiAnalysis.severity}
                          </Badge>
                        ) : null}
                        {selectedComplaint.aiAnalysis.urgency ? (
                          <Badge variant="outline">
                            {selectedComplaint.aiAnalysis.urgency}
                          </Badge>
                        ) : null}
                        <Badge variant="neutral">
                          {selectedComplaint.aiAnalysis.adminReviewStatus.replace('_', ' ')}
                        </Badge>
                      </div>

                      <p className="font-mono text-[11px] text-charcoal">
                        DEPT: {selectedComplaint.aiAnalysis.recommendedDepartment} · CAT:{' '}
                        {selectedComplaint.aiAnalysis.suggestedCategory?.replace('_', ' ')}
                      </p>
                      <p className="text-charcoal/85">
                        <strong>Suggested Action:</strong>{' '}
                        {selectedComplaint.aiAnalysis.suggestedAction}
                      </p>
                      {selectedComplaint.aiAnalysis.rationale ? (
                        <p className="text-charcoal/70">{selectedComplaint.aiAnalysis.rationale}</p>
                      ) : null}

                      {/* Duplicate Detection Review (Never auto-merges) */}
                      <div className="border-t border-charcoal/20 pt-2 space-y-1.5">
                        <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-forest">
                          Potential Duplicates (
                          {selectedComplaint.aiAnalysis.potentialDuplicates.length})
                        </p>
                        {selectedComplaint.aiAnalysis.potentialDuplicates.length === 0 ? (
                          <p className="text-[11px] text-charcoal/70">
                            No overlapping complaints detected in the last 30 days.
                          </p>
                        ) : (
                          selectedComplaint.aiAnalysis.potentialDuplicates.map((dup) => (
                            <div
                              key={dup.complaintId}
                              className="border border-charcoal bg-white p-2 space-y-1"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-heading font-semibold text-charcoal">
                                  {dup.title}
                                </span>
                                <Badge variant="lime">
                                  {Math.round(dup.similarityScore * 100)}%
                                </Badge>
                              </div>
                              <p className="text-[11px] text-charcoal/75">{dup.reason}</p>
                              <button
                                type="button"
                                onClick={() => {
                                  const found = complaints.find((c) => c.id === dup.complaintId)
                                  if (found) handleSelectTicket(found)
                                }}
                                className="cursor-pointer font-mono text-[10px] uppercase text-forest underline"
                              >
                                Inspect candidate →
                              </button>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Admin Review Controls */}
                      <div className="flex flex-wrap gap-1.5 border-t border-charcoal/20 pt-2">
                        <button
                          type="button"
                          onClick={() => void handleAiReviewAction('accepted')}
                          className="cursor-pointer border border-charcoal bg-forest px-2.5 py-1 font-mono text-[10px] uppercase text-ivory hover:bg-charcoal"
                        >
                          Accept &amp; Stage
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAiReviewAction('overridden')}
                          className="cursor-pointer border border-charcoal bg-white px-2.5 py-1 font-mono text-[10px] uppercase text-charcoal hover:bg-soft-grey"
                        >
                          Override
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAiReviewAction('dismissed')}
                          className="cursor-pointer border border-charcoal bg-white px-2.5 py-1 font-mono text-[10px] uppercase text-charcoal hover:bg-soft-grey"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-charcoal/75">
                      Run AI triage to classify severity, urgency, department routing, and check
                      for potential duplicate complaints. Admin decisions always remain manual.
                    </p>
                  )}
                </div>

                {saveNotice ? (
                  <div
                    role="status"
                    className="flex items-center gap-2 border border-charcoal bg-forest p-3 text-xs text-ivory"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-lime" aria-hidden="true" />
                    <span>{saveNotice}</span>
                  </div>
                ) : null}

                <form onSubmit={handleSaveChanges} className="space-y-3 border-t border-charcoal pt-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="insp-status"
                        className="block font-mono text-[11px] uppercase tracking-wider text-charcoal"
                      >
                        Official Status
                      </label>
                      <select
                        id="insp-status"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as ComplaintStatus)}
                        className="mt-1 w-full border border-charcoal bg-ivory px-2.5 py-2 text-xs text-charcoal"
                      >
                        <option value="open">Open</option>
                        <option value="in_review">In Review</option>
                        <option value="escalated">Escalated</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="insp-priority"
                        className="block font-mono text-[11px] uppercase tracking-wider text-charcoal"
                      >
                        Official Priority
                      </label>
                      <select
                        id="insp-priority"
                        value={editPriority}
                        onChange={(e) => setEditPriority(e.target.value as ComplaintPriority)}
                        className="mt-1 w-full border border-charcoal bg-ivory px-2.5 py-2 text-xs text-charcoal"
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
                      htmlFor="insp-dept"
                      className="block font-mono text-[11px] uppercase tracking-wider text-charcoal"
                    >
                      Assigned Department
                    </label>
                    <input
                      id="insp-dept"
                      type="text"
                      value={editDepartment}
                      onChange={(e) => setEditDepartment(e.target.value)}
                      placeholder="Facilities & Maintenance"
                      className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-xs text-charcoal"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="insp-notes"
                      className="block font-mono text-[11px] uppercase tracking-wider text-charcoal"
                    >
                      Resolution / Admin Notes
                    </label>
                    <textarea
                      id="insp-notes"
                      rows={3}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Visible to student on ticket status tracker..."
                      className="mt-1 w-full border border-charcoal bg-ivory px-3 py-2 text-xs text-charcoal"
                    />
                  </div>

                  <Button type="submit" variant="primary" size="md" disabled={saving} className="w-full">
                    {saving ? 'Updating Ticket...' : 'Update Complaint'}
                  </Button>
                </form>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  )
}

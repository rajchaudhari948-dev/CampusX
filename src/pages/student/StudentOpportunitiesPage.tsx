import { useEffect, useState } from 'react'
import { Compass, ExternalLink, Search } from 'lucide-react'
import {
  Badge,
  Card,
  EmptyState,
  LoadingState,
  PaginationControls,
  SectionHeader,
} from '@/components/ui'
import { opportunitiesService } from '@/services'
import { DEFAULT_PAGE_SIZE, type Opportunity, type OpportunityCategory } from '@/types'
import { parseSafeHttpsUrl } from '@/utils'

const CATEGORIES: Array<{ label: string; value: 'all' | OpportunityCategory }> = [
  { label: 'All', value: 'all' },
  { label: 'Hackathons', value: 'hackathon' },
  { label: 'Internships', value: 'internship' },
  { label: 'Workshops', value: 'workshop' },
  { label: 'College Events', value: 'club_event' },
  { label: 'Research', value: 'research' },
  { label: 'Scholarships', value: 'scholarship' },
]

export default function StudentOpportunitiesPage() {
  const [items, setItems] = useState<Opportunity[]>([])
  const [categoryFilter, setCategoryFilter] = useState<'all' | OpportunityCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
        const res = await opportunitiesService.listOpportunities({
          page,
          pageSize,
          category: categoryFilter,
          search: debouncedSearch,
        })
        if (!cancelled) {
          setItems(res.items)
          setTotalCount(res.totalCount)
          setTotalPages(res.totalPages)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load opportunities.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [page, pageSize, categoryFilter, debouncedSearch])

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="04 // CAMPUS OPPORTUNITIES"
        title="Opportunities & Events"
        description="Explore published hackathons, internships, workshops, and college events."
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => {
                setLoading(true)
                setCategoryFilter(cat.value)
                setPage(1)
              }}
              className={[
                'cursor-pointer border border-charcoal px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors',
                categoryFilter === cat.value
                  ? 'bg-lime font-semibold text-charcoal'
                  : 'bg-white/75 text-charcoal hover:bg-forest hover:text-ivory',
              ].join(' ')}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal/60"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search opportunities..."
            aria-label="Search campus opportunities"
            className="w-full border border-charcoal bg-white py-2 pr-3 pl-9 text-xs text-charcoal"
          />
        </div>
      </div>

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/40 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      {loading ? (
        <LoadingState label="Loading campus opportunities..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Compass}
          code="NO_OPPORTUNITIES"
          title="No matching opportunities"
          description="No published opportunities match this category or search query in Supabase."
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((item) => {
              const safeApplyUrl = parseSafeHttpsUrl(item.applyUrl)
              return (
                <Card key={item.id} tone="white" className="flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="forest">{item.category.replace('_', ' ')}</Badge>
                      <span className="font-mono text-xs text-charcoal/70">
                        DUE {new Date(item.deadline).toLocaleDateString()}
                      </span>
                    </div>
                    <h2 className="font-heading text-lg font-bold text-charcoal">{item.title}</h2>
                    <p className="font-mono text-xs text-forest">
                      {item.organization} · {item.location}
                    </p>
                    <p className="text-sm text-charcoal/75">{item.summary}</p>
                  </div>

                  {safeApplyUrl ? (
                    <a
                      href={safeApplyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between border border-charcoal bg-lime px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-charcoal hover:bg-forest hover:text-ivory"
                    >
                      <span>Apply / Register</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </Card>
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
      )}
    </div>
  )
}

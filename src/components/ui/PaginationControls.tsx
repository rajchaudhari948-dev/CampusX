import { memo } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PAGE_SIZE_OPTIONS } from '@/types/pagination'

export interface PaginationControlsProps {
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  onPageChange: (nextPage: number) => void
  onPageSizeChange?: (nextSize: number) => void
  isLoading?: boolean
}

export const PaginationControls = memo(function PaginationControls({
  page,
  pageSize,
  totalCount,
  totalPages,
  onPageChange,
  onPageSizeChange,
  isLoading = false,
}: PaginationControlsProps) {
  if (totalCount === 0) return null

  const startItem = (page - 1) * pageSize + 1
  const endItem = Math.min(page * pageSize, totalCount)

  return (
    <div className="flex flex-col gap-3 border border-charcoal bg-white/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="font-mono text-xs text-charcoal/80">
        SHOWING {startItem}–{endItem} OF {totalCount}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {onPageSizeChange ? (
          <label className="inline-flex items-center gap-2 font-mono text-xs text-charcoal">
            <span>PER PAGE</span>
            <select
              aria-label="Items per page"
              value={pageSize}
              disabled={isLoading}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="border border-charcoal bg-ivory px-2 py-1 text-xs text-charcoal"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={isLoading || page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="inline-flex cursor-pointer items-center gap-1 border border-charcoal bg-ivory px-2.5 py-1 font-mono text-xs uppercase text-charcoal hover:bg-forest hover:text-ivory disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>

          <span className="px-2 font-mono text-xs text-charcoal">
            {page} / {totalPages}
          </span>

          <button
            type="button"
            disabled={isLoading || page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="inline-flex cursor-pointer items-center gap-1 border border-charcoal bg-ivory px-2.5 py-1 font-mono text-xs uppercase text-charcoal hover:bg-forest hover:text-ivory disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
})

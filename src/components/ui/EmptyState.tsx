import { memo, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export interface EmptyStateProps {
  icon?: LucideIcon
  code?: string
  title: string
  description: string
  action?: ReactNode
  className?: string
}

export const EmptyState = memo(function EmptyState({
  icon: Icon,
  code = 'EMPTY_STATE',
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={[
        'flex flex-col items-start justify-between gap-4 border border-charcoal bg-white/70 p-6 sm:flex-row sm:items-center sm:p-8',
        className,
      ].join(' ')}
    >
      <div className="space-y-2">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-forest">
          {Icon ? <Icon className="h-4 w-4" aria-hidden="true" /> : null}
          <span>{code}</span>
        </div>
        <h2 className="font-heading text-lg font-semibold text-charcoal">{title}</h2>
        <p className="max-w-xl text-sm leading-relaxed text-charcoal/75">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
})

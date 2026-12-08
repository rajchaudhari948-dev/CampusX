import { memo, type ReactNode } from 'react'

export interface SectionHeaderProps {
  kicker?: string
  title: string
  description?: string
  action?: ReactNode
  className?: string
}

export const SectionHeader = memo(function SectionHeader({
  kicker,
  title,
  description,
  action,
  className = '',
}: SectionHeaderProps) {
  return (
    <div
      className={[
        'flex flex-col gap-4 border-b border-charcoal pb-5 sm:flex-row sm:items-end sm:justify-between',
        className,
      ].join(' ')}
    >
      <div className="space-y-1.5">
        {kicker ? (
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-forest">
            {kicker}
          </p>
        ) : null}
        <h1 className="font-heading text-2xl font-bold tracking-tight text-charcoal sm:text-3xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-sm leading-relaxed text-charcoal/75">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
})

import { memo, type ReactNode } from 'react'

type BadgeVariant = 'lime' | 'forest' | 'neutral' | 'outline'

export interface BadgeProps {
  variant?: BadgeVariant
  children: ReactNode
  className?: string
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  lime: 'bg-lime text-charcoal border-charcoal',
  forest: 'bg-forest text-ivory border-forest',
  neutral: 'bg-soft-grey text-charcoal border-charcoal/30',
  outline: 'bg-transparent text-charcoal border-charcoal',
}

export const Badge = memo(function Badge({
  variant = 'neutral',
  children,
  className = '',
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 border px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-wider',
        BADGE_CLASSES[variant],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  )
})

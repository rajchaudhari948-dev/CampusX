import { memo } from 'react'

export interface LoadingStateProps {
  label?: string
  className?: string
}

export const LoadingState = memo(function LoadingState({
  label = 'Loading module...',
  className = '',
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={[
        'flex min-h-[180px] flex-col items-center justify-center gap-3 border border-dashed border-charcoal/40 bg-white/50 p-8 text-center',
        className,
      ].join(' ')}
    >
      <span
        aria-hidden="true"
        className="h-6 w-6 animate-spin border-2 border-charcoal border-t-lime"
      />
      <p className="font-mono text-xs uppercase tracking-widest text-charcoal/75">{label}</p>
    </div>
  )
})

import { memo, type HTMLAttributes, type ReactNode } from 'react'

type CardTone = 'ivory' | 'forest' | 'white' | 'charcoal'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone
  padded?: boolean
  children: ReactNode
}

const TONE_CLASSES: Record<CardTone, string> = {
  ivory: 'bg-ivory text-charcoal border-charcoal',
  white: 'bg-white/80 text-charcoal border-charcoal',
  forest: 'bg-forest text-ivory border-charcoal',
  charcoal: 'bg-charcoal text-ivory border-charcoal',
}

export const Card = memo(function Card({
  tone = 'white',
  padded = true,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={[
        'border',
        padded ? 'p-5 sm:p-6' : '',
        TONE_CLASSES[tone],
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </div>
  )
})

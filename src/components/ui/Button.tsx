import { memo, type ButtonHTMLAttributes, type ReactNode } from 'react'

type ButtonVariant = 'primary' | 'accent' | 'outline' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  children: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-forest text-ivory border border-charcoal hover:bg-charcoal hover:text-lime',
  accent:
    'bg-lime text-charcoal border border-charcoal hover:bg-forest hover:text-ivory',
  outline:
    'bg-transparent text-charcoal border border-charcoal hover:bg-charcoal hover:text-ivory',
  ghost:
    'bg-transparent text-charcoal border border-transparent hover:border-soft-grey hover:bg-white/60',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs tracking-wider',
  md: 'px-5 py-2.5 text-sm tracking-wide',
  lg: 'px-7 py-3.5 text-sm tracking-wider',
}

export const Button = memo(function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center gap-2 font-heading font-semibold uppercase',
        'transition-transform transition-colors duration-150 ease-out cx-gpu',
        'active:translate-y-px disabled:opacity-50 disabled:pointer-events-none cursor-pointer',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </button>
  )
})

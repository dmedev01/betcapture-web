'use client'

import { ArrowLeft, Delete } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { formatAmount } from '@/lib/format'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'ink' | 'outline' | 'ghost' | 'danger' | 'accent'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground active:brightness-90',
  ink: 'bg-ink text-ink-foreground active:bg-ink/85',
  outline: 'border-2 border-ink bg-card text-foreground active:bg-secondary',
  ghost: 'bg-transparent text-foreground active:bg-secondary',
  danger: 'bg-destructive text-destructive-foreground active:brightness-90',
  accent: 'bg-accent text-accent-foreground active:brightness-95',
}

export function PosButton({
  variant = 'primary',
  size = 'lg',
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'md' | 'lg' }) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex select-none items-center justify-center gap-2 rounded-lg font-semibold transition-[filter,background-color] disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ring',
        size === 'lg' ? 'h-14 px-5 text-base' : 'h-12 px-4 text-sm',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  )
}

export function Money({
  value,
  currency,
  className,
  currencyClassName,
}: {
  value: number
  currency?: string
  className?: string
  currencyClassName?: string
}) {
  return (
    <span className={cn('font-mono font-semibold tabular whitespace-nowrap', className)}>
      {formatAmount(value)}
      {currency && <span className={cn('ml-1 text-[0.7em] font-medium opacity-70', currencyClassName)}>{currency}</span>}
    </span>
  )
}

export function AppBar({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string
  subtitle?: string
  onBack?: () => void
  right?: ReactNode
}) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-1 border-b border-border bg-card px-1">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Retour"
          className="flex size-12 items-center justify-center rounded-lg active:bg-secondary"
        >
          <ArrowLeft className="size-6" aria-hidden />
        </button>
      )}
      <div className={cn('flex min-w-0 flex-1 flex-col', !onBack && 'pl-3')}>
        <h1 className="truncate text-lg font-bold leading-tight">{title}</h1>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {right}
    </header>
  )
}

export function Keypad({
  onDigit,
  onDelete,
  onClear,
  extraKey = '00',
}: {
  onDigit: (d: string) => void
  onDelete: () => void
  onClear?: () => void
  extraKey?: string
}) {
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
  const keyClass =
    'flex h-12 items-center justify-center rounded-lg bg-card font-mono text-xl font-semibold active:bg-secondary border border-border'
  return (
    <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Pavé numérique">
      {keys.map((k) => (
        <button key={k} type="button" className={keyClass} onClick={() => onDigit(k)}>
          {k}
        </button>
      ))}
      {onClear ? (
        <button type="button" className={cn(keyClass, 'font-sans text-sm')} onClick={onClear}>
          Effacer
        </button>
      ) : (
        <button type="button" className={keyClass} onClick={() => onDigit(extraKey)}>
          {extraKey}
        </button>
      )}
      <button type="button" className={keyClass} onClick={() => onDigit('0')}>
        0
      </button>
      <button type="button" className={keyClass} onClick={onDelete} aria-label="Supprimer le dernier chiffre">
        <Delete className="size-6" aria-hidden />
      </button>
    </div>
  )
}

export function Barcode({ value, className }: { value: string; className?: string }) {
  const bars = value
    .split('')
    .flatMap((ch, i) => {
      const d = Number(ch) || 0
      return [1 + (d % 3), 1 + ((d + i) % 2), 2 + ((d * 7) % 3), 1]
    })
  return (
    <div className={cn('flex h-12 items-stretch justify-center', className)} aria-hidden>
      {bars.map((w, i) => (
        <span key={i} className={i % 2 === 0 ? 'bg-ink' : 'bg-transparent'} style={{ width: w * 1.4 }} />
      ))}
    </div>
  )
}

'use client'

import { Delete } from 'lucide-react'
import type { Formula, Slot } from '@/lib/pricing'
import { FORMULA_LABEL } from '@/lib/pricing'
import { cn } from '@/lib/utils'

function Cell({ slot, base, onRemove }: { slot?: Slot; base?: boolean; onRemove?: () => void }) {
  if (slot === undefined) {
    return <span className="flex size-9 items-center justify-center rounded-md border-2 border-dashed border-input" aria-hidden />
  }
  return (
    <button
      type="button"
      onClick={onRemove}
      aria-label={slot === 'X' ? 'Retirer X' : `Retirer ${slot}`}
      className={cn(
        'flex size-9 items-center justify-center rounded-md font-mono text-base font-bold',
        slot === 'X' && 'border-2 border-ink bg-card text-foreground',
        slot !== 'X' && base && 'bg-accent text-accent-foreground ring-2 ring-ink',
        slot !== 'X' && !base && 'bg-primary text-primary-foreground',
      )}
    >
      {slot}
    </button>
  )
}

export function CombinationBar({
  k,
  line,
  formula,
  canPlaceholder,
  onPlaceholder,
  onRemoveAt,
  onBackspace,
  onClear,
}: {
  k: number
  line: Slot[]
  formula: Formula | null
  canPlaceholder: boolean
  onPlaceholder: () => void
  onRemoveAt: (index: number) => void
  onBackspace: () => void
  onClear: () => void
}) {
  const champ = line.includes('X')
  const positions = Array.from({ length: k }, (_, i) => line[i])
  const extra = line.slice(k)

  return (
    <section aria-label="Combinaison" className="mx-3 flex shrink-0 flex-col gap-2 rounded-lg border border-border bg-card p-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase text-muted-foreground">Combinaison</span>
        <span
          aria-live="polite"
          className={cn(
            'rounded px-1.5 py-0.5 text-xs font-bold',
            formula ? 'bg-ink text-ink-foreground' : 'bg-secondary text-muted-foreground',
          )}
        >
          {formula ? FORMULA_LABEL[formula] : 'En cours'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {positions.map((slot, i) => (
          <Cell key={`p${i}`} slot={slot} base={champ} onRemove={() => onRemoveAt(i)} />
        ))}
        {champ && line.length >= k && (
          <>
            <span className="px-0.5 font-mono text-lg font-bold text-muted-foreground" aria-hidden>
              /
            </span>
            {extra.length === 0 ? (
              <span className="flex h-9 items-center rounded-md bg-primary/10 px-2 text-sm font-semibold">Tous</span>
            ) : (
              extra.map((slot, i) => <Cell key={`a${i}`} slot={slot} onRemove={() => onRemoveAt(k + i)} />)
            )}
          </>
        )}
        {!champ && extra.map((slot, i) => <Cell key={`c${i}`} slot={slot} onRemove={() => onRemoveAt(k + i)} />)}
      </div>

      {k > 1 && (
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={onPlaceholder}
            disabled={!canPlaceholder}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg border-2 border-ink bg-card font-mono text-lg font-bold active:bg-secondary disabled:border-border disabled:text-muted-foreground"
          >
            X
            <span className="font-sans text-xs font-semibold">Champ</span>
          </button>
          <button
            type="button"
            onClick={onBackspace}
            disabled={line.length === 0}
            aria-label="Effacer le dernier"
            className="flex size-11 items-center justify-center rounded-lg border border-border bg-card active:bg-secondary disabled:text-muted-foreground"
          >
            <Delete className="size-5" aria-hidden />
          </button>
          <button
            type="button"
            onClick={onClear}
            disabled={line.length === 0}
            className="h-11 rounded-lg border border-border bg-card px-3 text-sm font-semibold active:bg-secondary disabled:text-muted-foreground"
          >
            Vider
          </button>
        </div>
      )}
    </section>
  )
}

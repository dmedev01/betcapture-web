'use client'

import type { Runner } from '@/lib/mock-data'
import { cn } from '@/lib/utils'

export function RunnerGrid({
  runners,
  bases,
  associates,
  champTotal,
  onToggle,
}: {
  runners: Runner[]
  bases: number[]
  associates: number[]
  champTotal: boolean
  onToggle: (num: number) => void
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5 px-3" role="group" aria-label="Partants">
      {runners.map((r) => {
        const baseIndex = bases.indexOf(r.num)
        const assocIndex = associates.indexOf(r.num)
        const isBase = baseIndex >= 0
        const isAssoc = assocIndex >= 0
        const impliedAssoc = champTotal && !isBase && !r.scratched
        return (
          <button
            key={r.num}
            type="button"
            disabled={r.scratched}
            onClick={() => onToggle(r.num)}
            aria-pressed={isBase || isAssoc}
            aria-label={`${r.num} ${r.name}${r.scratched ? ', non partant' : ''}${isBase ? ', base' : ''}`}
            className={cn(
              'relative flex h-14 flex-col items-center justify-center rounded-lg border-2 leading-none transition-colors',
              r.scratched && 'border-dashed border-input bg-secondary text-muted-foreground',
              !r.scratched && !isBase && !isAssoc && 'border-border bg-card active:bg-secondary',
              isAssoc && 'border-primary bg-primary text-primary-foreground',
              isBase && 'border-ink bg-accent text-accent-foreground',
              impliedAssoc && 'border-primary/60 bg-primary/10',
            )}
          >
            <span className={cn('font-mono text-xl font-bold', r.scratched && 'line-through')}>{r.num}</span>
            <span className="mt-1 text-[10px] font-medium opacity-80">
              {r.scratched ? 'NP' : r.cote.toLocaleString('fr-FR', { minimumFractionDigits: 1 })}
            </span>
            {(isBase || isAssoc) && (
              <span
                className={cn(
                  'absolute right-1 top-1 rounded px-1 text-[9px] font-bold',
                  isBase ? 'bg-ink text-ink-foreground' : 'bg-primary-foreground text-primary',
                )}
              >
                {isBase ? `B${baseIndex + 1}` : assocIndex + 1}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

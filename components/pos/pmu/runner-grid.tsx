'use client'

import type { Runner } from '@/lib/mock-data'
import type { Slot } from '@/lib/pricing'
import { cn } from '@/lib/utils'

export function RunnerGrid({
  runners,
  line,
  k,
  champ,
  champTotal,
  onToggle,
}: {
  runners: Runner[]
  line: Slot[]
  k: number
  champ: boolean
  champTotal: boolean
  onToggle: (num: number) => void
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5 px-3" role="group" aria-label="Partants">
      {runners.map((r) => {
        const index = line.indexOf(r.num)
        const picked = index >= 0
        const isBase = champ && picked && index < k
        const isAssoc = champ && picked && index >= k
        const impliedAssoc = champTotal && !picked && !r.scratched
        const badge = !picked ? null : champ ? (isBase ? `${index + 1}e` : 'A') : `${index + 1}`
        return (
          <button
            key={r.num}
            type="button"
            disabled={r.scratched}
            onClick={() => onToggle(r.num)}
            aria-pressed={picked}
            aria-label={`${r.num} ${r.name}${r.scratched ? ', non partant' : ''}${isBase ? `, position ${index + 1}` : ''}${isAssoc ? ', associé' : ''}`}
            className={cn(
              'relative flex h-14 flex-col items-center justify-center rounded-lg border-2 leading-none',
              r.scratched && 'border-dashed border-input bg-secondary text-muted-foreground',
              !r.scratched && !picked && 'border-border bg-card active:bg-secondary',
              picked && !isBase && 'border-primary bg-primary text-primary-foreground',
              isBase && 'border-ink bg-accent text-accent-foreground',
              impliedAssoc && 'border-primary/60 bg-primary/10',
            )}
          >
            <span className={cn('font-mono text-xl font-bold', r.scratched && 'line-through')}>{r.num}</span>
            <span className="mt-1 text-[10px] font-medium opacity-80">
              {r.scratched ? 'NP' : r.cote.toLocaleString('fr-FR', { minimumFractionDigits: 1 })}
            </span>
            {badge && (
              <span
                className={cn(
                  'absolute right-1 top-1 rounded px-1 text-[9px] font-bold',
                  isBase ? 'bg-ink text-ink-foreground' : 'bg-primary-foreground text-primary',
                )}
              >
                {badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

'use client'

import { BatteryMedium, CloudOff, Printer, Signal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatTime } from '@/lib/format'
import { cn } from '@/lib/utils'

export function StatusBar({
  wordmark,
  online,
  printerOk,
  onDemo,
}: {
  wordmark: string
  online: boolean
  printerOk: boolean
  onDemo: () => void
}) {
  const [time, setTime] = useState<string | null>(null)
  useEffect(() => {
    const tick = () => setTime(formatTime(new Date()))
    tick()
    const id = setInterval(tick, 15000)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="flex h-7 shrink-0 items-center gap-2 bg-ink px-3 text-[11px] font-medium text-ink-foreground">
      <span className="font-mono tabular">{time ?? '--:--'}</span>
      <span className="truncate font-bold tracking-wide">{wordmark}</span>
      <button
        type="button"
        onClick={onDemo}
        className="rounded-sm border border-ink-foreground/40 px-1.5 text-[10px] font-semibold uppercase tracking-wider lg:hidden"
      >
        Démo
      </button>
      <span className="ml-auto flex items-center gap-2">
        <span className={cn('flex items-center gap-1', !online && 'text-accent')}>
          {online ? <Signal className="size-3.5" aria-hidden /> : <CloudOff className="size-3.5" aria-hidden />}
          {online ? '4G' : 'Hors ligne'}
        </span>
        <span className={cn('flex items-center gap-1', !printerOk && 'text-accent')}>
          <Printer className="size-3.5" aria-hidden />
          <span className="sr-only">Imprimante</span>
          {printerOk ? 'OK' : 'Papier'}
        </span>
        <span className="flex items-center gap-1">
          <BatteryMedium className="size-4" aria-hidden />
          72%
        </span>
      </span>
    </div>
  )
}

'use client'

import { X } from 'lucide-react'
import { formatTicketNumber } from '@/lib/format'
import { DEMO_TICKETS } from '@/lib/mock-data'
import { OPERATORS, type OperatorCode } from '@/lib/operators'
import { DEVICE_SIZES, SCENARIOS, type DeviceSize, type Scenario } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'

export function DemoPanel({
  operator,
  device,
  scenario,
  onOperator,
  onDevice,
  onScenario,
  onDemoTicket,
  onClose,
}: {
  operator: OperatorCode
  device: DeviceSize
  scenario: Scenario
  onOperator: (o: OperatorCode) => void
  onDevice: (d: DeviceSize) => void
  onScenario: (s: Scenario) => void
  onDemoTicket: (n: string) => void
  onClose?: () => void
}) {
  return (
    <aside aria-label="Contrôles de démonstration" className="flex w-full flex-col gap-5 text-sm">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Bet Capture · maquette</p>
          <h2 className="text-xl font-bold text-balance">Terminal agent</h2>
          <p className="mt-1 leading-relaxed text-muted-foreground text-pretty">
            Simulez la réponse du serveur, l’imprimante et le réseau pour parcourir chaque état d’une vente.
          </p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-11 shrink-0 items-center justify-center rounded-lg active:bg-secondary">
            <X className="size-5" aria-hidden />
          </button>
        )}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">Opérateur (marque blanche)</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {Object.values(OPERATORS).map((o) => (
            <button
              key={o.code}
              type="button"
              aria-pressed={operator === o.code}
              onClick={() => onOperator(o.code)}
              className={cn(
                'flex h-12 flex-col items-start justify-center rounded-lg border-2 px-2 text-left leading-tight',
                operator === o.code ? 'border-ink bg-card' : 'border-transparent bg-card/60',
              )}
            >
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <span className="size-3 rounded-full" style={{ background: o.brand }} aria-hidden />
                {o.name}
              </span>
              <span className="text-[11px] text-muted-foreground">{o.country}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="hidden flex-col gap-2 lg:flex">
        <legend className="mb-2 font-semibold">Écran du terminal</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(DEVICE_SIZES) as DeviceSize[]).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={device === d}
              onClick={() => onDevice(d)}
              className={cn(
                'h-10 rounded-lg border-2 font-mono text-xs font-semibold',
                device === d ? 'border-ink bg-card' : 'border-transparent bg-card/60',
              )}
            >
              {DEVICE_SIZES[d].label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-2 font-semibold">Réponse à la prochaine validation</legend>
        {SCENARIOS.map((s) => (
          <label
            key={s.id}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-lg border-2 bg-card px-3 py-2',
              scenario === s.id ? 'border-ink' : 'border-transparent',
            )}
          >
            <input
              type="radio"
              name="scenario"
              checked={scenario === s.id}
              onChange={() => onScenario(s.id)}
              className="size-4 accent-[var(--ink)]"
            />
            <span className="flex flex-col leading-tight">
              <span className="font-semibold">{s.label}</span>
              <span className="text-xs text-muted-foreground">{s.detail}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <p className="rounded-lg bg-card px-3 py-2 text-xs leading-relaxed">
        <span className="font-semibold">PARAMETRES → Configuration Serveur</span> demande le code technicien{' '}
        <span className="font-mono font-bold">9007</span>.
      </p>

      <div className="flex flex-col gap-1.5">
        <p className="font-semibold">Tickets de démonstration</p>
        {DEMO_TICKETS.map((t) => (
          <button
            key={t.number}
            type="button"
            onClick={() => onDemoTicket(t.number)}
            className="flex h-11 items-center justify-between rounded-lg bg-card px-3 text-left active:bg-secondary"
          >
            <span className="font-mono text-xs">{formatTicketNumber(t.number)}</span>
            <span className="text-xs font-semibold">{t.label}</span>
          </button>
        ))}
      </div>
    </aside>
  )
}

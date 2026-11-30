'use client'

import { CircleCheck, Loader2, Minus, Plus, Printer, RotateCcw, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatAmount, formatTicketNumber, formatTime } from '@/lib/format'
import type { DaySummary } from '@/lib/mock-data'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario, SoldTicket } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, Money, PosButton } from './primitives'

type Tab = 'synthese' | 'versement' | 'tickets'
const DENOMINATIONS = [10000, 5000, 2000, 1000, 500, 250, 100]

export function CaisseScreen({
  operator,
  day,
  availableCredit,
  tickets,
  scenario,
  onRemit,
  onCancelTicket,
  onBack,
}: {
  operator: OperatorConfig
  day: DaySummary
  availableCredit: number
  tickets: SoldTicket[]
  scenario: Scenario
  onRemit: (amount: number) => void
  onCancelTicket: (number: string) => void
  onBack: () => void
}) {
  const [tab, setTab] = useState<Tab>('synthese')
  const dueToRemit = day.sales - day.payouts - day.cancellations - day.remitted

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Caisse" subtitle={`Journée du ${new Date().toLocaleDateString('fr-FR')}`} onBack={onBack} />
      <div className="grid shrink-0 grid-cols-3 gap-1 border-b border-border bg-card p-1.5" role="tablist">
        {(
          [
            ['synthese', 'Synthèse'],
            ['versement', 'Versement'],
            ['tickets', 'Tickets'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn('h-11 rounded-md text-sm font-semibold', tab === id ? 'bg-ink text-ink-foreground' : 'active:bg-secondary')}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'synthese' && <Synthese operator={operator} day={day} availableCredit={availableCredit} due={dueToRemit} onVersement={() => setTab('versement')} />}
      {tab === 'versement' && <Versement operator={operator} due={dueToRemit} scenario={scenario} onRemit={onRemit} />}
      {tab === 'tickets' && <Tickets operator={operator} tickets={tickets} onCancel={onCancelTicket} />}
    </div>
  )
}

function Row({ label, value, sign, strong }: { label: string; value: number; sign?: '+' | '−'; strong?: boolean }) {
  return (
    <div className={cn('flex items-center justify-between py-2', strong ? 'border-t-2 border-ink' : 'border-b border-border')}>
      <span className={cn('text-sm', strong && 'font-bold')}>{label}</span>
      <span className={cn('font-mono tabular', strong ? 'text-xl font-bold' : 'text-base font-semibold')}>
        {sign && <span className="mr-1 text-muted-foreground">{sign}</span>}
        {formatAmount(value)}
      </span>
    </div>
  )
}

function Synthese({
  operator,
  day,
  availableCredit,
  due,
  onVersement,
}: {
  operator: OperatorConfig
  day: DaySummary
  availableCredit: number
  due: number
  onVersement: () => void
}) {
  const [printing, setPrinting] = useState<'idle' | 'printing' | 'done'>('idle')
  useEffect(() => {
    if (printing !== 'printing') return
    const id = setTimeout(() => setPrinting('done'), 1200)
    return () => clearTimeout(id)
  }, [printing])

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <div className="flex flex-col rounded-xl bg-card px-3 py-1">
          <Row label={`Ventes (${day.ticketsSold} tickets)`} value={day.sales} sign="+" />
          <Row label={`Paiements (${day.ticketsPaid})`} value={day.payouts} sign="−" />
          <Row label="Annulations" value={day.cancellations} sign="−" />
          <Row label="Déjà versé" value={day.remitted} sign="−" />
          <Row label={`Net à verser (${operator.currency})`} value={due} strong />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2.5">
          <span className="text-sm">Crédit disponible</span>
          <Money value={availableCredit} currency={operator.currency} className="text-lg" />
        </div>
        {printing === 'done' && (
          <p className="flex items-center gap-2 rounded-lg bg-success px-3 py-2 text-sm font-semibold text-success-foreground">
            <CircleCheck className="size-5" aria-hidden /> Rapport d’activité imprimé
          </p>
        )}
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border p-3">
        <PosButton variant="outline" disabled={printing === 'printing'} onClick={() => setPrinting('printing')}>
          {printing === 'printing' ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Printer className="size-5" aria-hidden />}
          Rapport
        </PosButton>
        <PosButton onClick={onVersement} disabled={due <= 0}>
          Verser
        </PosButton>
      </div>
    </>
  )
}

function Versement({
  operator,
  due,
  scenario,
  onRemit,
}: {
  operator: OperatorConfig
  due: number
  scenario: Scenario
  onRemit: (amount: number) => void
}) {
  const [counts, setCounts] = useState<Record<number, number>>({})
  const [phase, setPhase] = useState<'count' | 'sending' | 'done' | 'failed'>('count')
  const [remitted, setRemitted] = useState(0)
  const declared = DENOMINATIONS.reduce((s, d) => s + d * (counts[d] ?? 0), 0)
  const gap = declared - due

  useEffect(() => {
    if (phase !== 'sending') return
    const id = setTimeout(() => {
      if (scenario === 'network-lost') return setPhase('failed')
      setRemitted(declared)
      onRemit(declared)
      setCounts({})
      setPhase('done')
    }, 1400)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const step = (d: number, delta: number) => setCounts((c) => ({ ...c, [d]: Math.max(0, (c[d] ?? 0) + delta) }))

  if (phase === 'sending')
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <Loader2 className="size-10 animate-spin" aria-hidden />
        <p className="text-lg font-bold">Envoi du versement…</p>
      </div>
    )
  if (phase === 'done' || phase === 'failed')
    return (
      <>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <span
            className={cn(
              'flex size-16 items-center justify-center rounded-full',
              phase === 'done' ? 'bg-success text-success-foreground' : 'bg-destructive text-destructive-foreground',
            )}
          >
            {phase === 'done' ? <CircleCheck className="size-9" aria-hidden /> : <XCircle className="size-9" aria-hidden />}
          </span>
          <p className="text-xl font-bold">{phase === 'done' ? 'Versement enregistré' : 'Versement non enregistré'}</p>
          {phase === 'done' ? (
            <>
              <Money value={remitted} currency={operator.currency} className="text-3xl" />
              <p className="text-sm text-muted-foreground">Reçu imprimé. Remettez les fonds au caissier.</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Le serveur n’a pas répondu. Gardez les fonds et réessayez.</p>
          )}
        </div>
        <div className="shrink-0 border-t border-border p-3">
          <PosButton className="w-full" onClick={() => setPhase(phase === 'failed' ? 'sending' : 'count')}>
            {phase === 'failed' ? (
              <>
                <RotateCcw className="size-5" aria-hidden /> Réessayer
              </>
            ) : (
              'Terminé'
            )}
          </PosButton>
        </div>
      </>
    )

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 py-2">
        <p className="pb-1 text-xs font-semibold text-muted-foreground">Comptez billets et pièces</p>
        <ul className="flex flex-col">
          {DENOMINATIONS.map((d) => (
            <li key={d} className="flex items-center gap-2 border-b border-border py-1.5">
              <span className="w-16 font-mono text-sm font-bold tabular">{formatAmount(d)}</span>
              <button
                type="button"
                aria-label={`Retirer un ${d}`}
                onClick={() => step(d, -1)}
                className="flex size-11 items-center justify-center rounded-lg border border-border bg-card active:bg-secondary"
              >
                <Minus className="size-5" aria-hidden />
              </button>
              <span className="w-8 text-center font-mono text-lg font-bold tabular">{counts[d] ?? 0}</span>
              <button
                type="button"
                aria-label={`Ajouter un ${d}`}
                onClick={() => step(d, 1)}
                className="flex size-11 items-center justify-center rounded-lg border border-border bg-card active:bg-secondary"
              >
                <Plus className="size-5" aria-hidden />
              </button>
              <span className="ml-auto font-mono text-sm tabular text-muted-foreground">{formatAmount(d * (counts[d] ?? 0))}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5 border-t border-border bg-card p-3">
        <div className="flex justify-between text-sm">
          <span>Attendu</span>
          <Money value={due} />
        </div>
        <div className="flex items-end justify-between">
          <span className="text-sm font-semibold">Déclaré</span>
          <Money value={declared} currency={operator.currency} className="text-2xl leading-none" />
        </div>
        {declared > 0 && gap !== 0 && (
          <p className={cn('text-xs font-semibold', gap < 0 ? 'text-destructive' : 'text-foreground')}>
            {gap < 0 ? `Manquant ${formatAmount(-gap)} — sera noté comme écart` : `Excédent ${formatAmount(gap)}`}
          </p>
        )}
        <PosButton className="mt-1 w-full" disabled={declared === 0} onClick={() => setPhase('sending')}>
          Verser {formatAmount(declared)} {operator.currency}
        </PosButton>
      </div>
    </>
  )
}

function Tickets({ operator, tickets, onCancel }: { operator: OperatorConfig; tickets: SoldTicket[]; onCancel: (n: string) => void }) {
  const [confirming, setConfirming] = useState<string | null>(null)
  const [reprinted, setReprinted] = useState<string | null>(null)
  const windowMs = operator.limits.cancelWindowMinutes * 60000

  if (tickets.length === 0)
    return <p className="p-6 text-center text-sm text-muted-foreground">Aucun ticket vendu depuis l’ouverture de session.</p>

  return (
    <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      {tickets.map((t) => {
        const cancellable = !t.cancelled && Date.now() - t.soldAt.getTime() < windowMs
        return (
          <li key={t.number} className="flex flex-col gap-2 border-b border-border bg-card px-3 py-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-sm font-bold">{formatTicketNumber(t.number)}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {formatTime(t.soldAt)} · {t.lines.map((l) => l.gameLabel).join(', ')}
                </p>
              </div>
              <Money value={t.total} className={cn('text-base', t.cancelled && 'line-through opacity-60')} />
            </div>
            {t.cancelled ? (
              <p className="text-xs font-semibold text-destructive">Annulé · crédit restitué</p>
            ) : confirming === t.number ? (
              <div className="flex flex-col gap-2 rounded-lg bg-destructive/10 p-2">
                <p className="text-xs font-semibold">Annuler ce ticket et rendre {formatAmount(t.total)} au client ?</p>
                <div className="grid grid-cols-2 gap-2">
                  <PosButton size="md" variant="outline" onClick={() => setConfirming(null)}>
                    Non
                  </PosButton>
                  <PosButton
                    size="md"
                    variant="danger"
                    onClick={() => {
                      onCancel(t.number)
                      setConfirming(null)
                    }}
                  >
                    Oui, annuler
                  </PosButton>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <PosButton size="md" variant="outline" onClick={() => setReprinted(t.number)}>
                  <Printer className="size-4" aria-hidden />
                  {reprinted === t.number ? 'Réimprimé' : 'Réimprimer'}
                </PosButton>
                <PosButton size="md" variant="outline" disabled={!cancellable} onClick={() => setConfirming(t.number)}>
                  {cancellable ? 'Annuler' : `Délai ${operator.limits.cancelWindowMinutes} min dépassé`}
                </PosButton>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

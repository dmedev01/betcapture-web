'use client'

import { ChevronRight, CircleCheck, Loader2, Minus, Plus, Printer, RotateCcw, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatAmount, formatTicketNumber, formatTime } from '@/lib/format'
import { AGENT, RACES, type DaySummary, type RaceSales } from '@/lib/mock-data'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario, SoldTicket } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { PayoutScreen } from './payout-screen'
import { AppBar, Money, PosButton } from './primitives'
import { AGENT_PIN, DevicePinDialog } from './settings/access-dialogs'

export type CaisseView = 'menu' | 'solde' | 'ticket' | 'annuler' | 'hippique' | 'versement'
const DENOMINATIONS = [10000, 5000, 2000, 1000, 500, 250, 100]
const CAISSE_PIN = AGENT_PIN

export function CaisseScreen({
  operator,
  day,
  availableCredit,
  tickets,
  raceSales,
  scenario,
  initialView = 'menu',
  payoutPrefill,
  onPaid,
  onRemit,
  onCancelTicket,
  onBack,
}: {
  operator: OperatorConfig
  day: DaySummary
  availableCredit: number
  tickets: SoldTicket[]
  raceSales: RaceSales
  scenario: Scenario
  initialView?: CaisseView
  payoutPrefill?: string
  onPaid: (amount: number) => void
  onRemit: (amount: number) => void
  onCancelTicket: (number: string) => void
  onBack: () => void
}) {
  const [unlocked, setUnlocked] = useState(false)
  const [view, setView] = useState<CaisseView>(initialView)
  const dueToRemit = day.sales - day.payouts - day.cancellations - day.remitted
  const toMenu = () => setView('menu')

  if (!unlocked)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Caisse" onBack={onBack} />
        <DevicePinDialog
          expected={CAISSE_PIN}
          label="PIN agent"
          prompt="Entrez votre PIN pour accéder à la caisse."
          errorText="PIN incorrect. Réessayez."
          onSuccess={() => setUnlocked(true)}
          onDismiss={onBack}
        />
      </div>
    )

  if (view === 'ticket')
    return <PayoutScreen operator={operator} scenario={scenario} prefill={payoutPrefill} onPaid={onPaid} onBack={toMenu} />

  if (view === 'menu') {
    const items: { id: Exclude<CaisseView, 'menu'> | 'loto'; label: string; soon?: boolean }[] = [
      { id: 'solde', label: 'SOLDE' },
      { id: 'ticket', label: 'TICKET GAGNANT' },
      { id: 'annuler', label: 'ANNULER TICKET' },
      { id: 'hippique', label: 'RAPPORTS HIPPIQUE' },
      ...(operator.products.includes('LOTO') ? [{ id: 'loto' as const, label: 'RAPPORT LOTO', soon: true }] : []),
      { id: 'versement', label: 'VERSEMENT' },
    ]
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Caisse" subtitle={`Journée du ${new Date().toLocaleDateString('fr-FR')}`} onBack={onBack} />
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                disabled={item.soon}
                onClick={() => item.id !== 'loto' && setView(item.id)}
                className="flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 text-left text-sm font-bold active:bg-secondary disabled:opacity-60"
              >
                {item.label}
                {item.soon ? (
                  <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">BIENTÔT</span>
                ) : (
                  <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                )}
              </button>
            </li>
          ))}
        </ul>
        <div className="shrink-0 border-t border-border p-3">
          <PosButton variant="outline" className="w-full" onClick={onBack}>
            Précédent
          </PosButton>
        </div>
      </div>
    )
  }

  const titles = { solde: 'Solde', annuler: 'Annuler ticket', hippique: 'Rapports hippique', versement: 'Versement' } as const
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title={titles[view]} subtitle="Caisse" onBack={toMenu} />
      {view === 'solde' && (
        <Solde
          operator={operator}
          day={day}
          availableCredit={availableCredit}
          due={dueToRemit}
          scenario={scenario}
          onVersement={() => setView('versement')}
        />
      )}
      {view === 'versement' && <Versement operator={operator} due={dueToRemit} scenario={scenario} onRemit={onRemit} />}
      {view === 'annuler' && <Tickets operator={operator} tickets={tickets} onCancel={onCancelTicket} />}
      {view === 'hippique' && <HippiqueReport operator={operator} raceSales={raceSales} />}
    </div>
  )
}

function HippiqueReport({ operator, raceSales }: { operator: OperatorConfig; raceSales: RaceSales }) {
  const [printing, setPrinting] = useState<'idle' | 'printing' | 'done'>('idle')
  useEffect(() => {
    if (printing !== 'printing') return
    const id = setTimeout(() => setPrinting('done'), 1200)
    return () => clearTimeout(id)
  }, [printing])

  const rows = RACES.filter((r) => raceSales[r.id]?.tickets)
  const total = rows.reduce((s, r) => s + raceSales[r.id].sales, 0)
  const count = rows.reduce((s, r) => s + raceSales[r.id].tickets, 0)

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {rows.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">Aucune vente hippique pour le moment.</p>
        ) : (
          <ul className="flex flex-col rounded-xl bg-card px-3 py-1">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 border-b border-border py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    {r.id} · {r.depart}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.name} · {raceSales[r.id].tickets} tickets
                  </p>
                </div>
                <span className="font-mono text-base font-semibold tabular">{formatAmount(raceSales[r.id].sales)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between border-t-2 border-ink py-2">
              <span className="text-sm font-bold">
                Total ({count} tickets, {operator.currency})
              </span>
              <span className="font-mono text-xl font-bold tabular">{formatAmount(total)}</span>
            </li>
          </ul>
        )}
        {printing === 'done' && (
          <p className="flex items-center gap-2 rounded-lg bg-success px-3 py-2 text-sm font-semibold text-success-foreground">
            <CircleCheck className="size-5" aria-hidden /> Rapport hippique imprimé
          </p>
        )}
      </div>
      <div className="shrink-0 border-t border-border p-3">
        <PosButton className="w-full" variant="outline" disabled={printing === 'printing' || rows.length === 0} onClick={() => setPrinting('printing')}>
          {printing === 'printing' ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Printer className="size-5" aria-hidden />}
          Imprimer le rapport
        </PosButton>
      </div>
    </>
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

function Solde({
  operator,
  day,
  availableCredit,
  due,
  scenario,
  onVersement,
}: {
  operator: OperatorConfig
  day: DaySummary
  availableCredit: number
  due: number
  scenario: Scenario
  onVersement: () => void
}) {
  const [load, setLoad] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [printing, setPrinting] = useState<'idle' | 'printing' | 'done'>('idle')

  useEffect(() => {
    if (load !== 'loading') return
    const id = setTimeout(() => {
      if (scenario === 'network-lost') return setLoad('failed')
      setUpdatedAt(new Date())
      setLoad('ready')
    }, 900)
    return () => clearTimeout(id)
  }, [load, scenario])

  useEffect(() => {
    if (printing !== 'printing') return
    const id = setTimeout(() => setPrinting('done'), 1200)
    return () => clearTimeout(id)
  }, [printing])

  if (load === 'loading')
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center" role="status">
        <Loader2 className="size-10 animate-spin" aria-hidden />
        <p className="text-base font-bold">Consultation du solde…</p>
      </div>
    )

  if (load === 'failed')
    return (
      <>
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-destructive text-destructive-foreground">
            <XCircle className="size-9" aria-hidden />
          </span>
          <p className="text-xl font-bold">Solde indisponible</p>
          <p className="text-sm text-muted-foreground">Le serveur n’a pas répondu. Vérifiez le réseau et réessayez.</p>
        </div>
        <div className="shrink-0 border-t border-border p-3">
          <PosButton className="w-full" onClick={() => setLoad('loading')}>
            <RotateCcw className="size-5" aria-hidden /> Réessayer
          </PosButton>
        </div>
      </>
    )

  const limit = AGENT.creditLimit
  const used = Math.max(0, limit - availableCredit)
  const usedPct = Math.min(100, Math.round((used / limit) * 100))

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <section aria-labelledby="solde-due" className="flex flex-col gap-1 rounded-xl bg-primary p-4 text-primary-foreground">
          <h2 id="solde-due" className="text-sm font-semibold opacity-90">
            Solde à verser
          </h2>
          <p className="font-mono text-4xl font-bold leading-none tabular">
            {formatAmount(Math.max(0, due))}
            <span className="ml-1.5 text-base font-semibold opacity-80">{operator.currency}</span>
          </p>
          {updatedAt && <p className="text-xs opacity-80">Mis à jour à {formatTime(updatedAt)}</p>}
        </section>

        <section aria-labelledby="solde-detail" className="flex flex-col rounded-xl bg-card px-3 pt-2.5 pb-1">
          <h2 id="solde-detail" className="text-xs font-semibold text-muted-foreground">
            Détail des mouvements
          </h2>
          <Row label={`Ventes (${day.ticketsSold} tickets)`} value={day.sales} sign="+" />
          <Row label={`Paiements gagnants (${day.ticketsPaid})`} value={day.payouts} sign="−" />
          <Row label="Annulations" value={day.cancellations} sign="−" />
          <Row label="Déjà versé" value={day.remitted} sign="−" />
          <Row label={`Solde (${operator.currency})`} value={due} strong />
        </section>

        <section aria-labelledby="solde-credit" className="flex flex-col gap-2 rounded-xl bg-card p-3">
          <div className="flex items-center justify-between">
            <h2 id="solde-credit" className="text-xs font-semibold text-muted-foreground">
              Crédit de jeu
            </h2>
            <span className="text-xs text-muted-foreground">Plafond {formatAmount(limit)}</span>
          </div>
          <div className="flex items-end justify-between">
            <span className="text-sm">Disponible</span>
            <Money value={availableCredit} currency={operator.currency} className="text-xl" />
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-secondary"
            role="progressbar"
            aria-label="Crédit utilisé"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={usedPct}
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${usedPct}%` }} />
          </div>
          <p className="text-xs text-muted-foreground">
            Utilisé {formatAmount(used)} ({usedPct} %)
          </p>
        </section>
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

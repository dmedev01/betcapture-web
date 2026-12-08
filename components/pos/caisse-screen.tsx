'use client'

import { ChevronRight, CircleCheck, Info, Loader2, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatAmount } from '@/lib/format'
import { RACES, type DaySummary, type RaceSales } from '@/lib/mock-data'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario, SoldTicket } from '@/lib/terminal-types'
import { AnnulerTicketScreen } from './annuler-ticket-screen'
import { PayoutScreen } from './payout-screen'
import { AppBar, PosButton } from './primitives'
import { AGENT_PIN, DevicePinDialog } from './settings/access-dialogs'
import { MenuList, SoldeScreen } from './solde-screen'
import { VersementScreen, type VersementSlot } from './versement-screen'

export type CaisseView = 'menu' | 'solde' | 'ticket' | 'annuler' | 'hippique' | 'versement'
const CAISSE_PIN = AGENT_PIN

export function CaisseScreen({
  operator,
  availableCredit,
  tickets,
  raceSales,
  scenario,
  initialView = 'menu',
  payoutPrefill,
  onPaid,
  onRemit,
  onCancelTicket,
  versementSlot,
  onVersementSlotChange,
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
  versementSlot: VersementSlot | null
  onVersementSlotChange: (slot: VersementSlot | null) => void
  onBack: () => void
}) {
  const [unlocked, setUnlocked] = useState(false)
  const [view, setView] = useState<CaisseView>(initialView)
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
    return (
      <TicketGagnant operator={operator} scenario={scenario} prefill={payoutPrefill} onPaid={onPaid} onBack={toMenu} />
    )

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

  if (view === 'solde') return <SoldeScreen operator={operator} raceSales={raceSales} scenario={scenario} onBack={toMenu} />

  if (view === 'annuler')
    return (
      <AnnulerTicketScreen operator={operator} tickets={tickets} scenario={scenario} onCancel={onCancelTicket} onBack={toMenu} />
    )

  if (view === 'versement')
    return (
      <VersementScreen
        operator={operator}
        scenario={scenario}
        slot={versementSlot}
        onSlotChange={onVersementSlotChange}
        onRemit={onRemit}
        onBack={toMenu}
      />
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Rapports hippique" subtitle="Caisse" onBack={toMenu} />
      <HippiqueReport operator={operator} raceSales={raceSales} />
    </div>
  )
}

function TicketGagnant({
  operator,
  scenario,
  prefill,
  onPaid,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  prefill?: string
  onPaid: (amount: number) => void
  onBack: () => void
}) {
  const [product, setProduct] = useState<'PMU' | null>(prefill ? 'PMU' : null)
  const [notice, setNotice] = useState<string | null>(null)

  if (product === 'PMU')
    return (
      <PayoutScreen operator={operator} scenario={scenario} prefill={prefill} onPaid={onPaid} onBack={() => setProduct(null)} />
    )

  const items = [
    ...(operator.products.includes('HORSE') ? [{ label: 'PMU', onClick: () => setProduct('PMU' as const) }] : []),
    ...(operator.products.includes('LUCKY')
      ? [{ label: 'MILLIONNAIRE', soon: true, onClick: () => setNotice('Le paiement MILLIONNAIRE n’est pas encore disponible.') }]
      : []),
  ]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Ticket gagnant" subtitle="Choisissez un produit" onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <MenuList items={items} />
        {notice && (
          <p role="status" className="flex items-start gap-2 rounded-lg bg-secondary px-3 py-2 text-sm">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> {notice}
          </p>
        )}
      </div>
      <div className="shrink-0 border-t border-border p-3">
        <PosButton variant="outline" className="w-full" onClick={onBack}>
          Précédent
        </PosButton>
      </div>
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

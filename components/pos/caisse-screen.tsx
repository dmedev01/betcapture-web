'use client'

import { ChevronRight, Info } from 'lucide-react'
import { useState } from 'react'
import type { DaySummary, RaceSales } from '@/lib/mock-data'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario, SoldTicket } from '@/lib/terminal-types'
import { AnnulerTicketScreen } from './annuler-ticket-screen'
import { PayoutScreen } from './payout-screen'
import { AppBar, PosButton } from './primitives'
import { AGENT_PIN, DevicePinDialog } from './settings/access-dialogs'
import { RapportLotoScreen } from './rapport-loto-screen'
import { RapportsHippiqueScreen } from './rapports-hippique-screen'
import { MenuList, SoldeScreen } from './solde-screen'
import { VersementScreen, type VersementSlot } from './versement-screen'

export type CaisseView = 'menu' | 'solde' | 'ticket' | 'annuler' | 'hippique' | 'loto' | 'versement'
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
    const items: { id: Exclude<CaisseView, 'menu'>; label: string; soon?: boolean }[] = [
      { id: 'solde', label: 'SOLDE' },
      { id: 'ticket', label: 'TICKET GAGNANT' },
      { id: 'annuler', label: 'ANNULER TICKET' },
      { id: 'hippique', label: 'RAPPORTS HIPPIQUE' },
      ...(operator.products.includes('LOTO') ? [{ id: 'loto' as const, label: 'RAPPORT LOTO' }] : []),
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
                onClick={() => setView(item.id)}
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

  if (view === 'loto') return <RapportLotoScreen operator={operator} scenario={scenario} onBack={toMenu} />

  return <RapportsHippiqueScreen operator={operator} scenario={scenario} onBack={toMenu} />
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


'use client'

import { CircleAlert, CircleCheck, Loader2, ScanLine, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { formatAmount, formatTicketNumber } from '@/lib/format'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario, SoldTicket } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, PosButton } from './primitives'
import { MenuList } from './solde-screen'

type Product = 'PMU' | 'LOTO'
type Outcome = { tone: 'success' | 'info' | 'error'; title: string; detail: string; closesScreen: boolean }

const UNKNOWN_DEMO_REFERENCE = '451200000000'

export function AnnulerTicketScreen({
  operator,
  tickets,
  scenario,
  onCancel,
  onBack,
}: {
  operator: OperatorConfig
  tickets: SoldTicket[]
  scenario: Scenario
  onCancel: (number: string) => void
  onBack: () => void
}) {
  const [product, setProduct] = useState<Product | null>(null)

  if (product)
    return (
      <ReferenceStep
        product={product}
        operator={operator}
        tickets={tickets}
        scenario={scenario}
        onCancel={onCancel}
        onBack={() => setProduct(null)}
        onDone={onBack}
      />
    )

  const items = [
    ...(operator.products.includes('HORSE') ? [{ label: 'PMU', onClick: () => setProduct('PMU' as const) }] : []),
    ...(operator.products.includes('LOTO') ? [{ label: 'LOTO', onClick: () => setProduct('LOTO' as const) }] : []),
  ]

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Annuler ticket" subtitle="Choisissez un produit" onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <MenuList items={items} />
      </div>
      <div className="shrink-0 border-t border-border p-3">
        <PosButton variant="outline" className="w-full" onClick={onBack}>
          Précédent
        </PosButton>
      </div>
    </div>
  )
}

function ReferenceStep({
  product,
  operator,
  tickets,
  scenario,
  onCancel,
  onBack,
  onDone,
}: {
  product: Product
  operator: OperatorConfig
  tickets: SoldTicket[]
  scenario: Scenario
  onCancel: (number: string) => void
  onBack: () => void
  onDone: () => void
}) {
  const [reference, setReference] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const pending = tickets.find((t) => t.number === reference)

  const scan = () => {
    setError(null)
    setReference(tickets.find((t) => !t.cancelled)?.number ?? UNKNOWN_DEMO_REFERENCE)
  }

  const askConfirm = () => {
    if (reference.trim() === '') return setError('Entrez la référence du pari.')
    setError(null)
    setConfirming(true)
  }

  const send = () => {
    // The field is cleared as the request leaves so a double tap cannot resend a destructive action.
    const sent = reference
    setReference('')
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      setConfirming(false)
      setOutcome(resolve(sent))
    }, 1200)
  }

  const resolve = (ref: string): Outcome => {
    if (scenario === 'network-lost' || scenario === 'network-landed')
      return {
        tone: 'error',
        title: 'Annulation non confirmée',
        detail: 'Le serveur n’a pas répondu. Vérifiez le ticket avant de réessayer.',
        closesScreen: false,
      }
    const ticket = tickets.find((t) => t.number === ref)
    if (!ticket)
      return { tone: 'info', title: 'Ticket inconnu', detail: `Aucun pari enregistré avec la référence ${formatTicketNumber(ref) || ref}.`, closesScreen: true }
    if (ticket.cancelled)
      return { tone: 'info', title: 'Ticket déjà annulé', detail: 'Ce pari a déjà été annulé. Aucun montant à rendre.', closesScreen: true }
    if (Date.now() - ticket.soldAt.getTime() > operator.limits.cancelWindowMinutes * 60000)
      return {
        tone: 'error',
        title: 'Annulation refusée',
        detail: `Le délai de ${operator.limits.cancelWindowMinutes} min après la vente est dépassé.`,
        closesScreen: false,
      }
    onCancel(ticket.number)
    return {
      tone: 'success',
      title: 'Pari annulé',
      detail: `Rendez ${formatAmount(ticket.total)} ${operator.currency} au client.`,
      closesScreen: true,
    }
  }

  const closeOutcome = () => {
    const closes = outcome?.closesScreen
    setOutcome(null)
    if (closes) onDone()
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <AppBar title="Annuler ticket" subtitle={`Caisse · ${product}`} onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-bold">Référence ticket</span>
          <div className="flex gap-2">
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Référence ticket"
              value={reference}
              disabled={busy}
              onChange={(e) => {
                setReference(e.target.value.replace(/\D/g, ''))
                setError(null)
              }}
              className="h-14 min-w-0 flex-1 rounded-lg border-2 border-border bg-card px-3 font-mono text-xl font-bold tabular outline-none placeholder:font-sans placeholder:text-base placeholder:font-normal focus:border-ink"
            />
            <button
              type="button"
              onClick={scan}
              disabled={busy}
              aria-label="Scanner le code-barres"
              className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-ink text-ink-foreground active:bg-ink/85"
            >
              <ScanLine className="size-6" aria-hidden />
            </button>
          </div>
        </label>
        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">
            <TriangleAlert className="size-4 shrink-0" aria-hidden /> {error}
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Saisissez ou scannez la référence imprimée sur le ticket. Annulation possible jusqu’à{' '}
          {operator.limits.cancelWindowMinutes} min après la vente.
        </p>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border p-3">
        <PosButton variant="outline" disabled={busy} onClick={onBack}>
          Précédent
        </PosButton>
        <PosButton variant="danger" disabled={busy} onClick={askConfirm}>
          Annuler le pari
        </PosButton>
      </div>

      {confirming && (
        <Dialog label="Confirmer l’annulation">
          <p className="text-base font-bold">Confirmez-vous cette action ?</p>
          <div className="rounded-lg bg-secondary px-3 py-2">
            <p className="text-xs text-muted-foreground">Référence · {product}</p>
            <p className="font-mono text-lg font-bold tabular">{formatTicketNumber(reference) || reference}</p>
            {pending && !pending.cancelled && (
              <p className="text-sm">
                Montant à rendre : <span className="font-mono font-bold">{formatAmount(pending.total)}</span> {operator.currency}
              </p>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <PosButton size="md" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>
              Non
            </PosButton>
            <PosButton size="md" variant="danger" disabled={busy} onClick={send}>
              {busy ? <Loader2 className="size-5 animate-spin" aria-label="Processus en cours" /> : 'Oui'}
            </PosButton>
          </div>
        </Dialog>
      )}

      {outcome && (
        <Dialog label={outcome.title}>
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-full',
                outcome.tone === 'success' && 'bg-success text-success-foreground',
                outcome.tone === 'info' && 'bg-secondary text-foreground',
                outcome.tone === 'error' && 'bg-destructive text-destructive-foreground',
              )}
            >
              {outcome.tone === 'success' ? (
                <CircleCheck className="size-6" aria-hidden />
              ) : (
                <CircleAlert className="size-6" aria-hidden />
              )}
            </span>
            <div className="flex flex-col gap-0.5">
              <p className="text-base font-bold">{outcome.title}</p>
              <p className="text-sm leading-relaxed">{outcome.detail}</p>
            </div>
          </div>
          <PosButton size="md" className="w-full" onClick={closeOutcome}>
            OK
          </PosButton>
        </Dialog>
      )}
    </div>
  )
}

function Dialog({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/60 p-4">
      <div role="alertdialog" aria-modal="true" aria-label={label} className="flex w-full max-w-sm flex-col gap-3 rounded-xl bg-card p-4 shadow-xl">
        {children}
      </div>
    </div>
  )
}

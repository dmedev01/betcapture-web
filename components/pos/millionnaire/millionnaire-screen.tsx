'use client'

import { ChevronRight, Loader2, MoreVertical, Printer, RefreshCw, TicketCheck, TriangleAlert, Wallet } from 'lucide-react'
import { useState } from 'react'
import { AGENT } from '@/lib/mock-data'
import { formatAmount, formatTicketNumber } from '@/lib/format'
import { INSTANT_GAMES, instantReference, type InstantGame, type InstantSale, type InstantSlot } from '@/lib/millionnaire'
import { productLabel, type OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import { Dialog, type Notice, NoticeDialog } from '../loto/loto-dialogs'
import { AppBar, Barcode, PosButton } from '../primitives'

type Step = { name: 'games' } | { name: 'loading' } | { name: 'solde' } | { name: 'receipt'; sale: InstantSale }

export function MillionnaireScreen({
  operator,
  scenario,
  availableCredit,
  sales,
  slot,
  onSlotChange,
  onSold,
  onPrinterChange,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  availableCredit: number
  sales: InstantSale[]
  slot: InstantSlot | null
  onSlotChange: (slot: InstantSlot | null) => void
  onSold: (sale: InstantSale) => void
  onPrinterChange: (ok: boolean) => void
  onBack: () => void
}) {
  const title = productLabel('LUCKY', operator.code)
  const [step, setStep] = useState<Step>({ name: 'games' })
  const [confirming, setConfirming] = useState<InstantGame | null>(null)
  const [busy, setBusy] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  const noticeDialog = notice && <NoticeDialog notice={notice} onOk={() => setNotice(null)} />

  const send = (game: InstantGame) => {
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      setConfirming(null)
      if (scenario === 'rejected-balance' || game.price > availableCredit)
        return setNotice({ tone: 'error', title: 'Ticket refusé', detail: 'Crédit agent insuffisant. Aucun débit.' })
      if (scenario === 'rejected-closed')
        return setNotice({ tone: 'error', title: 'Ticket refusé', detail: `Les ventes ${title} sont fermées pour le moment. Aucun débit.` })
      if (scenario === 'network-lost') {
        onSlotChange({ kind: 'no-return', game, sentAt: new Date() })
        return
      }
      const sale: InstantSale = { reference: instantReference(), game, soldAt: new Date(), printed: scenario !== 'printer-paper' }
      onSold(sale)
      if (!sale.printed) {
        onPrinterChange(false)
        onSlotChange({ kind: 'no-print', sale })
        return
      }
      setStep({ name: 'receipt', sale })
      setNotice({ tone: 'success', title: 'Ticket accepté', detail: 'Le ticket a été imprimé. Remettez-le au client.' })
    }, 1200)
  }

  if (slot?.kind === 'no-return') {
    const cancel = () => {
      setBusy(true)
      setTimeout(() => {
        setBusy(false)
        onSlotChange(null)
        setNotice({ tone: 'success', title: 'Ticket annulé', detail: 'Le serveur a annulé le ticket. Aucun débit. Vous pouvez vendre à nouveau.' })
      }, 1200)
    }
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AppBar title={title} subtitle="Ticket non confirmé" onBack={onBack} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <p className="flex items-start gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold leading-relaxed text-destructive-foreground" role="alert">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            Le serveur n’a pas répondu. Le ticket a peut-être été vendu. Annulez-le avant d’en vendre un autre.
          </p>
          <GameSummary game={slot.game} currency={operator.currency} detail={`Envoyé à ${slot.sentAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`} />
          <p className="text-sm leading-relaxed text-muted-foreground">
            Ne remettez rien au client tant que le ticket n’est pas annulé ou confirmé. En cas de doute, vérifiez le SOLDE.
          </p>
        </div>
        <div className="flex shrink-0 gap-2 border-t border-border bg-card p-3">
          <PosButton variant="outline" className="flex-1" onClick={onBack} disabled={busy}>
            Précédent
          </PosButton>
          <PosButton variant="danger" className="flex-1" onClick={cancel} disabled={busy}>
            {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
            Annuler ticket
          </PosButton>
        </div>
        {noticeDialog}
      </div>
    )
  }

  if (slot?.kind === 'no-print') {
    const print = () => {
      setBusy(true)
      setTimeout(() => {
        setBusy(false)
        onPrinterChange(true)
        onSlotChange(null)
        setStep({ name: 'receipt', sale: { ...slot.sale, printed: true } })
        setNotice({ tone: 'success', title: 'Ticket imprimé', detail: 'Remettez le ticket au client.' })
      }, 1200)
    }
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AppBar title={title} subtitle="Enregistré · non imprimé" onBack={onBack} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <p className="flex items-start gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold leading-relaxed text-destructive-foreground" role="alert">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            Ticket vendu mais non imprimé. Rechargez le papier puis imprimez. Ne revendez pas ce ticket.
          </p>
          <InstantTicket operator={operator} sale={slot.sale} />
        </div>
        <div className="flex shrink-0 gap-2 border-t border-border bg-card p-3">
          <PosButton variant="outline" className="flex-1" onClick={onBack} disabled={busy}>
            Précédent
          </PosButton>
          <PosButton className="flex-1" onClick={print} disabled={busy}>
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Printer className="size-5" aria-hidden />}
            Imprimer
          </PosButton>
        </div>
        {noticeDialog}
      </div>
    )
  }

  if (step.name === 'receipt')
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AppBar title={`Ticket ${title}`} subtitle="Imprimé" onBack={() => setStep({ name: 'games' })} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <InstantTicket operator={operator} sale={step.sale} />
        </div>
        <div className="flex shrink-0 border-t border-border bg-card p-3">
          <PosButton className="flex-1" onClick={() => setStep({ name: 'games' })}>
            Nouveau ticket
          </PosButton>
        </div>
        {noticeDialog}
      </div>
    )

  if (step.name === 'solde') {
    const rows = INSTANT_GAMES.map((g) => {
      const sold = sales.filter((s) => s.game.id === g.id)
      return { game: g, count: sold.length, amount: sold.reduce((sum, s) => sum + s.game.price, 0) }
    })
    const total = rows.reduce((s, r) => s + r.amount, 0)
    const count = rows.reduce((s, r) => s + r.count, 0)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Solde" subtitle={`${title} · journée en cours`} onBack={() => setStep({ name: 'games' })} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <dl className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
            {rows.map((r) => (
              <div key={r.game.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <dt className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold">{r.game.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {r.count} ticket{r.count > 1 ? 's' : ''}
                  </span>
                </dt>
                <dd className="font-mono text-sm font-semibold tabular">
                  {formatAmount(r.amount)} {operator.currency}
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center justify-between gap-3 rounded-xl bg-ink px-4 py-3 text-ink-foreground">
            <span className="flex flex-col">
              <span className="text-sm font-bold">Total ventes</span>
              <span className="text-xs text-ink-foreground/70">
                {count} ticket{count > 1 ? 's' : ''}
              </span>
            </span>
            <span className="font-mono text-lg font-semibold tabular">
              {formatAmount(total)} {operator.currency}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 border-t border-border bg-card p-3">
          <PosButton variant="outline" className="flex-1" onClick={() => setStep({ name: 'games' })}>
            Précédent
          </PosButton>
        </div>
      </div>
    )
  }

  const reload = () => {
    setMenuOpen(false)
    setStep({ name: 'loading' })
    setTimeout(() => setStep({ name: 'games' }), 800)
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <AppBar
        title={title}
        subtitle="Ticket instantané · prix fixe"
        onBack={onBack}
        right={
          <button
            type="button"
            aria-label="Plus d’options"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="flex size-12 items-center justify-center rounded-lg active:bg-secondary"
          >
            <MoreVertical className="size-6" aria-hidden />
          </button>
        }
      />

      {step.name === 'loading' ? (
        <p className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-5 animate-spin" aria-hidden />
          Chargement des données…
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
          <p className="text-xs font-semibold text-muted-foreground">Choisissez un jeu · 1 ticket par vente</p>
          {INSTANT_GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => setConfirming(g)}
              className="flex min-h-16 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left active:bg-secondary"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-base font-bold">{g.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  Gros lot {formatAmount(g.topPrize)} {operator.currency}
                </span>
              </span>
              <span className="shrink-0 font-mono text-base font-semibold tabular">
                {formatAmount(g.price)} <span className="text-xs font-medium opacity-70">{operator.currency}</span>
              </span>
              <ChevronRight className="size-5 shrink-0" aria-hidden />
            </button>
          ))}
        </div>
      )}

      <div className="flex shrink-0 border-t border-border bg-card p-3">
        <PosButton variant="outline" className="flex-1" onClick={onBack}>
          Précédent
        </PosButton>
      </div>

      {menuOpen && (
        <div className="absolute inset-0 z-20" onClick={() => setMenuOpen(false)}>
          <div
            role="menu"
            aria-label="Options"
            className="absolute right-2 top-14 flex w-60 flex-col overflow-hidden rounded-xl border border-border bg-card py-1 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <MenuItem
              icon={TicketCheck}
              label="Ticket gagnant"
              onClick={() => {
                setMenuOpen(false)
                setNotice({ tone: 'error', title: 'Pas encore disponible', detail: `Le paiement des tickets ${title} n’est pas encore disponible.` })
              }}
            />
            <MenuItem
              icon={Wallet}
              label="Solde"
              onClick={() => {
                setMenuOpen(false)
                setStep({ name: 'solde' })
              }}
            />
            <MenuItem icon={RefreshCw} label="Recharger les données" onClick={reload} />
          </div>
        </div>
      )}

      {confirming && (
        <Dialog label="Confirmer la vente">
          <p className="text-lg font-bold">Confirmer la vente ?</p>
          <GameSummary game={confirming} currency={operator.currency} detail="1 ticket" />
          <p className="text-sm leading-relaxed text-muted-foreground">
            Encaissez {formatAmount(confirming.price)} {operator.currency} auprès du client avant d’envoyer.
          </p>
          <div className="flex gap-2">
            <PosButton variant="outline" size="md" className="flex-1" onClick={() => setConfirming(null)} disabled={busy}>
              Non
            </PosButton>
            <PosButton size="md" className="flex-1" onClick={() => send(confirming)} disabled={busy}>
              {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
              {busy ? 'Envoi…' : 'Envoyer'}
            </PosButton>
          </div>
        </Dialog>
      )}

      {noticeDialog}
    </div>
  )
}

function MenuItem({ icon: Icon, label, onClick }: { icon: typeof Wallet; label: string; onClick: () => void }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="flex h-12 items-center gap-3 px-4 text-left text-sm font-semibold active:bg-secondary">
      <Icon className="size-5 shrink-0" aria-hidden />
      {label}
    </button>
  )
}

function GameSummary({ game, currency, detail }: { game: InstantGame; currency: string; detail: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-secondary px-3 py-3">
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-base font-bold">{game.name}</span>
        <span className="text-xs text-muted-foreground">{detail}</span>
      </span>
      <span className="shrink-0 font-mono text-xl font-semibold tabular">
        {formatAmount(game.price)} <span className="text-xs font-medium opacity-70">{currency}</span>
      </span>
    </div>
  )
}

function InstantTicket({ operator, sale }: { operator: OperatorConfig; sale: InstantSale }) {
  const date = sale.soldAt.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
  const digits = sale.reference.replace(/\D/g, '')
  return (
    <article
      aria-label={`Ticket ${sale.reference}`}
      className="mx-auto flex w-full max-w-64 flex-col gap-1 bg-paper px-4 py-3 font-mono text-[11px] leading-snug text-ink shadow-md"
    >
      <p className="text-center text-xs font-bold">{operator.name}</p>
      <p className="text-center font-bold">{productLabel('LUCKY', operator.code)} · INSTANTANÉ</p>
      <p className="text-center">
        {AGENT.point} · {AGENT.id}
      </p>
      <hr className="my-1 border-dashed border-ink/40" />
      <p className="font-bold">{sale.game.name.toUpperCase()}</p>
      <p className="flex justify-between">
        <span>1 ticket</span>
        <span className="font-bold">
          {formatAmount(sale.game.price)} {operator.currency}
        </span>
      </p>
      <p>GROS LOT : {formatAmount(sale.game.topPrize)} {operator.currency}</p>
      <hr className="my-1 border-dashed border-ink/40" />
      <p>DATE : {date}</p>
      <Barcode value={digits} className="mt-1" />
      <p className="text-center text-xs font-bold tracking-widest">{formatTicketNumber(digits)}</p>
    </article>
  )
}

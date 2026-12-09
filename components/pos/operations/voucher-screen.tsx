'use client'

import { ChevronRight, Loader2, Printer, Smartphone, Ticket, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { AGENT } from '@/lib/mock-data'
import { formatAmount, formatTicketNumber } from '@/lib/format'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import {
  AIRTIME_PROVIDERS,
  formatRechargeCode,
  isPhoneValid,
  phoneHint,
  rechargeCode,
  serialNumber,
  voucherReference,
  type AirtimeProvider,
  type VoucherSale,
  type VoucherSlot,
} from '@/lib/vouchers'
import { Dialog, type Notice, NoticeDialog } from '../loto/loto-dialogs'
import { AppBar, Barcode, PosButton } from '../primitives'

type Step = { name: 'providers' } | { name: 'form'; provider: AirtimeProvider } | { name: 'receipt'; sale: VoucherSale }

export function VoucherScreen({
  operator,
  scenario,
  availableCredit,
  slot,
  onSlotChange,
  onSold,
  onPrinterChange,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  availableCredit: number
  slot: VoucherSlot | null
  onSlotChange: (slot: VoucherSlot | null) => void
  onSold: (sale: VoucherSale) => void
  onPrinterChange: (ok: boolean) => void
  onBack: () => void
}) {
  const providers = AIRTIME_PROVIDERS[operator.code]
  const currency = operator.currency
  const [step, setStep] = useState<Step>({ name: 'providers' })
  const [amount, setAmount] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<{ provider: AirtimeProvider; amount: number; phone: string | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  const noticeDialog = notice && <NoticeDialog notice={notice} onOk={() => setNotice(null)} />

  const openForm = (provider: AirtimeProvider) => {
    setAmount('')
    setPhone('')
    setError(null)
    setStep({ name: 'form', provider })
  }

  const send = () => {
    if (!confirming) return
    const { provider, amount: value, phone: number } = confirming
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      setConfirming(null)
      if (scenario === 'rejected-balance' || value > availableCredit)
        return setNotice({ tone: 'error', title: 'Vente refusée', detail: 'Crédit agent insuffisant. Aucun débit.' })
      if (scenario === 'rejected-closed')
        return setNotice({ tone: 'error', title: 'Vente refusée', detail: `${provider.name} n’est pas disponible pour le moment. Aucun débit.` })
      if (scenario === 'network-lost') {
        onSlotChange({ kind: 'no-return', provider, amount: value, phone: number, sentAt: new Date() })
        return
      }
      const sale: VoucherSale = {
        reference: voucherReference(),
        provider,
        amount: value,
        phone: number,
        code: provider.direct ? null : rechargeCode(),
        serial: serialNumber(),
        soldAt: new Date(),
        printed: scenario !== 'printer-paper',
      }
      onSold(sale)
      if (!sale.printed) {
        onPrinterChange(false)
        onSlotChange({ kind: 'no-print', sale })
        return
      }
      setStep({ name: 'receipt', sale })
      setNotice({
        tone: 'success',
        title: provider.direct ? 'Recharge effectuée' : 'Voucher vendu',
        detail: provider.direct ? `${formatAmount(value)} ${currency} crédités sur le ${number}. Remettez le reçu au client.` : 'Le coupon a été imprimé. Remettez-le au client.',
      })
    }, 1200)
  }

  if (slot?.kind === 'no-return') {
    const cancel = () => {
      setBusy(true)
      setTimeout(() => {
        setBusy(false)
        onSlotChange(null)
        setNotice({ tone: 'success', title: 'Vente annulée', detail: 'Le serveur a annulé la vente. Aucun débit. Vous pouvez vendre à nouveau.' })
      }, 1200)
    }
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AppBar title="Recharge voucher" subtitle="Vente non confirmée" onBack={onBack} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <p className="flex items-start gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold leading-relaxed text-destructive-foreground" role="alert">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            Le serveur n’a pas répondu. La vente a peut-être abouti. Annulez-la avant d’en faire une autre.
          </p>
          <SaleSummary
            provider={slot.provider}
            amount={slot.amount}
            currency={currency}
            detail={`${slot.phone ? `${slot.phone} · ` : ''}Envoyé à ${slot.sentAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`}
          />
          <p className="text-sm leading-relaxed text-muted-foreground">Ne remettez rien au client tant que la vente n’est pas annulée ou confirmée.</p>
        </div>
        <div className="flex shrink-0 gap-2 border-t border-border bg-card p-3">
          <PosButton variant="outline" className="flex-1" onClick={onBack} disabled={busy}>
            Précédent
          </PosButton>
          <PosButton variant="danger" className="flex-1" onClick={cancel} disabled={busy}>
            {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
            Annuler la vente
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
        setNotice({ tone: 'success', title: 'Coupon imprimé', detail: 'Remettez le coupon au client.' })
      }, 1200)
    }
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AppBar title="Recharge voucher" subtitle="Vendu · non imprimé" onBack={onBack} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <p className="flex items-start gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold leading-relaxed text-destructive-foreground" role="alert">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            Vente effectuée mais coupon non imprimé. Rechargez le papier puis imprimez. Ne revendez pas.
          </p>
          <Coupon operator={operator} sale={slot.sale} />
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
        <AppBar title="Coupon de recharge" subtitle="Imprimé" onBack={() => setStep({ name: 'providers' })} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <Coupon operator={operator} sale={step.sale} />
        </div>
        <div className="flex shrink-0 border-t border-border bg-card p-3">
          <PosButton className="flex-1" onClick={() => setStep({ name: 'providers' })}>
            Nouvelle vente
          </PosButton>
        </div>
        {noticeDialog}
      </div>
    )

  if (step.name === 'form') {
    const provider = step.provider
    const value = Number.parseInt(amount, 10)
    const validate = () => {
      if (!/^\d+$/.test(amount) || value <= 0) return setError('Saisissez un montant.')
      if (provider.direct && !isPhoneValid(phone, provider.mask)) return setError(`Numéro invalide : ${phoneHint(provider.mask)}.`)
      setError(null)
      setConfirming({ provider, amount: value, phone: provider.direct ? phone : null })
    }
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AppBar title={provider.name} subtitle={provider.direct ? 'Recharge directe sur un numéro' : 'Voucher · code PIN imprimé'} onBack={() => setStep({ name: 'providers' })} />
        <form
          className="flex min-h-0 flex-1 flex-col"
          onSubmit={(e) => {
            e.preventDefault()
            validate()
          }}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
            {provider.direct && (
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold">Téléphone du client</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoComplete="off"
                  value={phone}
                  maxLength={15}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  className="h-14 rounded-xl border border-border bg-card px-4 font-mono text-lg tabular outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
                  aria-describedby="phone-hint"
                />
                <span id="phone-hint" className="text-xs text-muted-foreground">
                  {phoneHint(provider.mask)}
                </span>
              </label>
            )}
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Montant ({currency})</span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={amount}
                maxLength={7}
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
                className="h-14 rounded-xl border border-border bg-card px-4 font-mono text-lg tabular outline-none focus:border-primary focus:ring-2 focus:ring-primary/30"
              />
            </label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Montants rapides">
              {provider.amounts.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={value === a}
                  onClick={() => setAmount(String(a))}
                  className="h-11 rounded-lg border border-border bg-card px-3 font-mono text-sm font-semibold tabular active:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {formatAmount(a)}
                </button>
              ))}
            </div>
            {error && (
              <p className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive" role="alert">
                <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                {error}
              </p>
            )}
          </div>
          <div className="flex shrink-0 gap-2 border-t border-border bg-card p-3">
            <PosButton type="button" variant="outline" className="flex-1" onClick={() => setStep({ name: 'providers' })}>
              Précédent
            </PosButton>
            <PosButton type="submit" className="flex-1">
              Valider
            </PosButton>
          </div>
        </form>

        {confirming && (
          <Dialog label="Confirmer la vente">
            <p className="text-lg font-bold">Confirmer la vente ?</p>
            <SaleSummary provider={confirming.provider} amount={confirming.amount} currency={currency} detail={confirming.phone ?? 'Voucher · 1 coupon'} />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Encaissez {formatAmount(confirming.amount)} {currency} auprès du client avant d’envoyer.
            </p>
            <div className="flex gap-2">
              <PosButton variant="outline" size="md" className="flex-1" onClick={() => setConfirming(null)} disabled={busy}>
                Non
              </PosButton>
              <PosButton size="md" className="flex-1" onClick={send} disabled={busy}>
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

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <AppBar title="Recharge voucher" subtitle="Choisissez l’opérateur" onBack={onBack} />
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {providers.map((p) => {
          const Icon = p.direct ? Smartphone : Ticket
          return (
            <li key={p.key}>
              <button
                type="button"
                onClick={() => openForm(p)}
                className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left active:bg-secondary"
              >
                <Icon className="size-6 shrink-0 text-primary" aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-base font-bold">{p.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{p.direct ? 'Crédit envoyé sur un numéro' : 'Code PIN imprimé sur coupon'}</span>
                </span>
                <ChevronRight className="size-5 shrink-0" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
      <div className="flex shrink-0 border-t border-border bg-card p-3">
        <PosButton variant="outline" className="flex-1" onClick={onBack}>
          Précédent
        </PosButton>
      </div>
      {noticeDialog}
    </div>
  )
}

function SaleSummary({ provider, amount, currency, detail }: { provider: AirtimeProvider; amount: number; currency: string; detail: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-secondary px-3 py-3">
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-base font-bold">{provider.name}</span>
        <span className="truncate font-mono text-xs text-muted-foreground">{detail}</span>
      </span>
      <span className="shrink-0 font-mono text-xl font-semibold tabular">
        {formatAmount(amount)} <span className="text-xs font-medium opacity-70">{currency}</span>
      </span>
    </div>
  )
}

function Coupon({ operator, sale }: { operator: OperatorConfig; sale: VoucherSale }) {
  const date = sale.soldAt.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
  const digits = sale.reference.replace(/\D/g, '')
  return (
    <article
      aria-label={`Coupon ${sale.reference}`}
      className="mx-auto flex w-full max-w-64 flex-col gap-1 bg-paper px-4 py-3 font-mono text-[11px] leading-snug text-ink shadow-md"
    >
      <p className="text-center text-xs font-bold">{operator.name}</p>
      <p className="text-center font-bold">COUPON DE RECHARGE</p>
      <p className="text-center">{sale.provider.name.toUpperCase()}</p>
      <hr className="my-1 border-dashed border-ink/40" />
      {sale.code && (
        <>
          <p>CODE RECHARGE :</p>
          <p className="text-center text-base font-bold tracking-wider">{formatRechargeCode(sale.code)}</p>
        </>
      )}
      <p>N° DE SÉRIE : {sale.serial}</p>
      {sale.phone && <p>N° DE TÉLÉPHONE : {sale.phone}</p>}
      <p className="flex justify-between">
        <span>MONTANT</span>
        <span className="font-bold">
          {formatAmount(sale.amount)} {operator.currency}
        </span>
      </p>
      <hr className="my-1 border-dashed border-ink/40" />
      <p>
        AGENT : {AGENT.id} · {AGENT.point}
      </p>
      <p>DATE : {date}</p>
      <Barcode value={digits} className="mt-1" />
      <p className="text-center text-xs font-bold tracking-widest">{formatTicketNumber(digits)}</p>
      <p className="text-center text-[10px]">Powered by Flexbet</p>
    </article>
  )
}

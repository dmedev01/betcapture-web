'use client'

import { CircleAlert, CircleCheck, Loader2, Printer, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { formatAmount } from '@/lib/format'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, PosButton } from './primitives'

export const DEMO_COMMERCIAL_PIN = '2468'
const AGENT_MATRICULE = 'AG-0412'

export type VersementSlot = {
  status: 'NO_RETURN' | 'NO_PRINT'
  amount: number
  commercial: string
  airtime: boolean
  reference: string
  date: Date
}

type Notice = { tone: 'success' | 'info' | 'error'; title: string; detail: string }

export function VersementScreen({
  operator,
  scenario,
  slot,
  onSlotChange,
  onRemit,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  slot: VersementSlot | null
  onSlotChange: (slot: VersementSlot | null) => void
  onRemit: (amount: number) => void
  onBack: () => void
}) {
  const [notice, setNotice] = useState<Notice | null>(null)
  const noticeDialog = notice && <NoticeDialog notice={notice} onOk={() => setNotice(null)} />

  if (slot?.status === 'NO_RETURN')
    return (
      <PendingCancel operator={operator} scenario={scenario} slot={slot} onSlotChange={onSlotChange} onBack={onBack} onNotice={setNotice}>
        {noticeDialog}
      </PendingCancel>
    )

  if (slot?.status === 'NO_PRINT')
    return (
      <Reprint operator={operator} scenario={scenario} slot={slot} onSlotChange={onSlotChange} onBack={onBack} onNotice={setNotice}>
        {noticeDialog}
      </Reprint>
    )

  return (
    <VersementForm operator={operator} scenario={scenario} onSlotChange={onSlotChange} onRemit={onRemit} onBack={onBack} onNotice={setNotice}>
      {noticeDialog}
    </VersementForm>
  )
}

function VersementForm({
  operator,
  scenario,
  onSlotChange,
  onRemit,
  onBack,
  onNotice,
  children,
}: {
  operator: OperatorConfig
  scenario: Scenario
  onSlotChange: (slot: VersementSlot | null) => void
  onRemit: (amount: number) => void
  onBack: () => void
  onNotice: (n: Notice) => void
  children: React.ReactNode
}) {
  const [amount, setAmount] = useState('')
  const [commercial, setCommercial] = useState('')
  const [pin, setPin] = useState('')
  const [airtime, setAirtime] = useState(false)
  const [airtimeConfirm, setAirtimeConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = () => {
    if (amount.trim() === '' || Number(amount) <= 0) return setError('Entrer Le Montant')
    if (commercial.trim() === '') return setError('Entrer le Code du Commercial')
    if (pin.trim() === '') return setError('Entrer le Pin du Commercial')
    setError(null)
    setBusy(true)
    const value = Number(amount)
    setTimeout(() => {
      setBusy(false)
      const held: VersementSlot = {
        status: 'NO_PRINT',
        amount: value,
        commercial,
        airtime,
        reference: `V${Date.now().toString().slice(-10)}`,
        date: new Date(),
      }
      if (scenario === 'network-lost' || scenario === 'network-landed') {
        onSlotChange({ ...held, status: 'NO_RETURN' })
        onNotice({
          tone: 'error',
          title: 'Versement non confirmé',
          detail: 'Le serveur n’a pas répondu. Ne versez pas une seconde fois : réglez la transaction en attente avant toute chose.',
        })
        return
      }
      if (pin !== DEMO_COMMERCIAL_PIN) {
        setPin('')
        onNotice({ tone: 'error', title: 'Versement refusé', detail: 'Pin du commercial incorrect.' })
        return
      }
      onRemit(value)
      onSlotChange(held)
    }, 1400)
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <AppBar title="Versement" subtitle="Caisse" onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <Field label="Montant" suffix={operator.currency}>
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Montant"
            value={amount}
            disabled={busy}
            onChange={(e) => {
              setAmount(e.target.value.replace(/\D/g, ''))
              setError(null)
            }}
            className={inputClass}
          />
        </Field>
        {amount && <p className="-mt-2 text-xs text-muted-foreground">{formatAmount(Number(amount))} {operator.currency}</p>}
        <Field label="Code Commercial">
          <input
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Code Commercial"
            value={commercial}
            disabled={busy}
            onChange={(e) => {
              setCommercial(e.target.value.replace(/\D/g, ''))
              setError(null)
            }}
            className={inputClass}
          />
        </Field>
        <Field label="Pin Commercial">
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Pin Commercial"
            value={pin}
            disabled={busy}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ''))
              setError(null)
            }}
            className={inputClass}
          />
        </Field>
        <label className="flex min-h-14 items-center gap-3 rounded-lg border-2 border-border bg-card px-3">
          <input
            type="checkbox"
            checked={airtime}
            disabled={busy}
            onChange={(e) => (e.target.checked ? setAirtimeConfirm(true) : setAirtime(false))}
            className="size-5 accent-ink"
          />
          <span className="text-sm font-bold">Versement Airtime ?</span>
        </label>
        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">
            <TriangleAlert className="size-4 shrink-0" aria-hidden /> {error}
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          Le commercial saisit son code et son PIN. Un reçu est imprimé en 2 exemplaires : un pour vous, un pour le commercial.
        </p>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border p-3">
        <PosButton variant="outline" disabled={busy} onClick={onBack}>
          Précédent
        </PosButton>
        <PosButton disabled={busy} onClick={submit}>
          {busy ? <Loader2 className="size-5 animate-spin" aria-label="Processus en cours" /> : 'Valider'}
        </PosButton>
      </div>

      {airtimeConfirm && (
        <Dialog label="Confirmer le versement airtime">
          <p className="text-base font-bold">Confirmez-vous cette action ?</p>
          <p className="text-sm leading-relaxed">Le montant sera versé sur le compte Airtime.</p>
          <div className="grid grid-cols-2 gap-2">
            <PosButton
              size="md"
              variant="outline"
              onClick={() => {
                setAirtime(false)
                setAirtimeConfirm(false)
              }}
            >
              Non
            </PosButton>
            <PosButton
              size="md"
              onClick={() => {
                setAirtime(true)
                setAirtimeConfirm(false)
              }}
            >
              Oui
            </PosButton>
          </div>
        </Dialog>
      )}
      {children}
    </div>
  )
}

function PendingCancel({
  operator,
  scenario,
  slot,
  onSlotChange,
  onBack,
  onNotice,
  children,
}: {
  operator: OperatorConfig
  scenario: Scenario
  slot: VersementSlot
  onSlotChange: (slot: VersementSlot | null) => void
  onBack: () => void
  onNotice: (n: Notice) => void
  children: React.ReactNode
}) {
  const [busy, setBusy] = useState(false)

  const cancel = () => {
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      onSlotChange(null)
      onNotice(
        scenario === 'network-landed'
          ? { tone: 'success', title: 'Versement annulé', detail: 'Le versement reçu par le serveur a été annulé. Vous pouvez recommencer.' }
          : { tone: 'info', title: 'Aucun versement trouvé', detail: 'Le serveur n’a jamais reçu ce versement. Vous pouvez recommencer.' },
      )
    }, 1200)
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <AppBar title="Versement" subtitle="Transaction en attente" onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <div className="flex items-start gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          Vous avez une transaction échouée. Validez pour annuler la transaction.
        </div>
        <dl className="flex flex-col rounded-xl bg-card px-3 py-1">
          <SlotRow label="Montant" value={`${formatAmount(slot.amount)} ${operator.currency}`} strong />
          <SlotRow label="Commercial" value={slot.commercial} />
          <SlotRow label="Référence" value={slot.reference} />
          <SlotRow label="Airtime" value={slot.airtime ? 'Oui' : 'Non'} />
        </dl>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Gardez les fonds tant que cette transaction n’est pas réglée.
        </p>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border p-3">
        <PosButton variant="outline" disabled={busy} onClick={onBack}>
          Précédent
        </PosButton>
        <PosButton variant="danger" disabled={busy} onClick={cancel}>
          {busy ? <Loader2 className="size-5 animate-spin" aria-label="Processus en cours" /> : 'Annuler la transaction'}
        </PosButton>
      </div>
      {children}
    </div>
  )
}

function Reprint({
  operator,
  scenario,
  slot,
  onSlotChange,
  onBack,
  onNotice,
  children,
}: {
  operator: OperatorConfig
  scenario: Scenario
  slot: VersementSlot
  onSlotChange: (slot: VersementSlot | null) => void
  onBack: () => void
  onNotice: (n: Notice) => void
  children: React.ReactNode
}) {
  const [busy, setBusy] = useState(false)

  const print = () => {
    setBusy(true)
    setTimeout(() => {
      setBusy(false)
      if (scenario === 'printer-paper') {
        onNotice({ tone: 'error', title: 'Impression impossible', detail: 'Plus de papier. Le versement reste enregistré : rechargez puis réimprimez.' })
        return
      }
      onSlotChange(null)
      onNotice({ tone: 'success', title: 'Reçu imprimé', detail: '2 exemplaires imprimés. Remettez les fonds et un reçu au commercial.' })
    }, 1200)
  }

  const date = slot.date.toLocaleDateString('fr-FR')
  const time = slot.date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <AppBar title="Versement" subtitle="Reçu non imprimé" onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto p-3">
        <p className="flex w-full items-center gap-2 rounded-lg bg-success px-3 py-2 text-sm font-semibold text-success-foreground">
          <CircleCheck className="size-5 shrink-0" aria-hidden /> Versement accepté. Imprimez le reçu.
        </p>
        <div className="w-full max-w-xs rounded-sm bg-card px-4 py-3 font-mono text-xs leading-relaxed shadow-sm">
          <p className="text-center font-bold">{operator.name}</p>
          <p className="text-center">{slot.reference}</p>
          <Rule />
          <p className="text-center font-bold">VERSEMENT AUX COMMERCIAUX</p>
          <Rule />
          <p>
            MONTANT VERSÉ : <span className="font-bold">{formatAmount(slot.amount)} {operator.currency}</span>
          </p>
          <p>MATRICULE AGENT : {AGENT_MATRICULE}</p>
          <p>MATRICULE COMMERCIAL : {slot.commercial}</p>
          {slot.airtime && <p>COMPTE : AIRTIME</p>}
          <Rule />
          <p>
            DATE : {date} {time}
          </p>
        </div>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border p-3">
        <PosButton variant="outline" disabled={busy} onClick={onBack}>
          Précédent
        </PosButton>
        <PosButton disabled={busy} onClick={print}>
          {busy ? <Loader2 className="size-5 animate-spin" aria-label="Impression en cours" /> : <Printer className="size-5" aria-hidden />}
          Imprimer
        </PosButton>
      </div>
      {children}
    </div>
  )
}

const inputClass =
  'h-14 w-full min-w-0 rounded-lg border-2 border-border bg-card px-3 font-mono text-xl font-bold tabular outline-none placeholder:font-sans placeholder:text-base placeholder:font-normal focus:border-ink'

function Field({ label, suffix, children }: { label: string; suffix?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-center justify-between text-sm font-bold">
        {label}
        {suffix && <span className="text-xs font-semibold text-muted-foreground">{suffix}</span>}
      </span>
      {children}
    </label>
  )
}

function SlotRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border py-2 last:border-b-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={cn('font-mono tabular', strong ? 'text-xl font-bold' : 'text-sm font-semibold')}>{value}</dd>
    </div>
  )
}

function Rule() {
  return <p aria-hidden className="my-1 border-t border-dashed border-ink/40" />
}

function NoticeDialog({ notice, onOk }: { notice: Notice; onOk: () => void }) {
  return (
    <Dialog label={notice.title}>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            notice.tone === 'success' && 'bg-success text-success-foreground',
            notice.tone === 'info' && 'bg-secondary text-foreground',
            notice.tone === 'error' && 'bg-destructive text-destructive-foreground',
          )}
        >
          {notice.tone === 'success' ? <CircleCheck className="size-6" aria-hidden /> : <CircleAlert className="size-6" aria-hidden />}
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="text-base font-bold">{notice.title}</p>
          <p className="text-sm leading-relaxed">{notice.detail}</p>
        </div>
      </div>
      <PosButton size="md" className="w-full" onClick={onOk}>
        OK
      </PosButton>
    </Dialog>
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

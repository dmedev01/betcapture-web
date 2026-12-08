'use client'

import { ChevronRight, Loader2, Printer, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { formatAmount } from '@/lib/format'
import { LOTTERIES, lineSummary, type LotoGame, type LotoLine, type LotoLottery } from '@/lib/loto'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import { AppBar, PosButton } from '../primitives'
import { Dialog, type Notice, NoticeDialog } from './loto-dialogs'
import { LotoPlay, type LotoReceipt } from './loto-play'

type Step =
  | { name: 'lotteries' }
  | { name: 'games'; lottery: LotoLottery }
  | { name: 'play'; lottery: LotoLottery; game: LotoGame }
  | { name: 'receipt'; receipt: LotoReceipt }

export function LotoScreen({
  operator,
  scenario,
  availableCredit,
  onSold,
  onPrinterChange,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  availableCredit: number
  onSold: (total: number) => void
  onPrinterChange: (ok: boolean) => void
  onBack: () => void
}) {
  const [step, setStep] = useState<Step>({ name: 'lotteries' })
  const [cart, setCart] = useState<LotoLine[]>([])
  const [discardAsked, setDiscardAsked] = useState(false)

  if (step.name === 'receipt')
    return (
      <Receipt
        operator={operator}
        receipt={step.receipt}
        onPrinterChange={onPrinterChange}
        onDone={() => setStep({ name: 'lotteries' })}
      />
    )

  if (step.name === 'play')
    return (
      <LotoPlay
        key={step.game.id}
        operator={operator}
        scenario={scenario}
        availableCredit={availableCredit}
        lottery={step.lottery}
        game={step.game}
        cart={cart}
        onCartChange={setCart}
        onSold={(receipt) => {
          onSold(receipt.total)
          if (!receipt.printed) onPrinterChange(false)
          setCart([])
          setStep({ name: 'receipt', receipt })
        }}
        onBack={() => setStep(step.lottery.games.length > 1 ? { name: 'games', lottery: step.lottery } : { name: 'lotteries' })}
      />
    )

  if (step.name === 'games') {
    const { lottery } = step
    const leave = () => (cart.length > 0 ? setDiscardAsked(true) : setStep({ name: 'lotteries' }))
    return (
      <div className="relative flex min-h-0 flex-1 flex-col">
        <AppBar title={lottery.name} subtitle={`Tirage ${lottery.drawTime} · choisissez un jeu`} onBack={leave} />
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
          {cart.length > 0 && (
            <p className="rounded-lg bg-secondary px-3 py-2 text-sm">
              Ticket en cours : {cart.length} ligne{cart.length > 1 ? 's' : ''} · {formatAmount(cart.reduce((s, l) => s + l.price, 0))}{' '}
              {operator.currency}
            </p>
          )}
          {lottery.games.map((g) => (
            <Row key={g.id} title={g.name} detail={`Base ${g.base} · ${g.formulas.map((f) => f.name).join(', ')}`} onClick={() => setStep({ name: 'play', lottery, game: g })} />
          ))}
        </div>
        <BottomBar onBack={leave} />
        {discardAsked && (
          <Dialog label="Ignorer le ticket">
            <p className="text-lg font-bold">Ignorer le ticket ?</p>
            <p className="text-sm leading-relaxed">
              Le ticket en cours ({cart.length} ligne{cart.length > 1 ? 's' : ''}) n’a pas été envoyé. Il sera perdu.
            </p>
            <div className="flex gap-2">
              <PosButton variant="outline" size="md" className="flex-1" onClick={() => setDiscardAsked(false)}>
                Non
              </PosButton>
              <PosButton variant="danger" size="md" className="flex-1" onClick={() => {
                setCart([])
                setDiscardAsked(false)
                setStep({ name: 'lotteries' })
              }}>
                Oui, ignorer
              </PosButton>
            </div>
          </Dialog>
        )}
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="LOTO" subtitle="Choisissez une loterie" onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {LOTTERIES.map((lottery) => (
          <Row
            key={lottery.id}
            title={lottery.name}
            detail={`Tirage ${lottery.drawTime} · ${lottery.balls} boules`}
            onClick={() =>
              setStep(lottery.games.length === 1 ? { name: 'play', lottery, game: lottery.games[0] } : { name: 'games', lottery })
            }
          />
        ))}
      </div>
      <BottomBar onBack={onBack} />
    </div>
  )
}

function Row({ title, detail, onClick }: { title: string; detail: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left active:bg-secondary"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-base font-bold">{title}</span>
        <span className="truncate text-xs text-muted-foreground">{detail}</span>
      </span>
      <ChevronRight className="size-5 shrink-0" aria-hidden />
    </button>
  )
}

function BottomBar({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex shrink-0 border-t border-border bg-card p-3">
      <PosButton variant="outline" className="flex-1" onClick={onBack}>
        Précédent
      </PosButton>
    </div>
  )
}

function Receipt({
  operator,
  receipt,
  onPrinterChange,
  onDone,
}: {
  operator: OperatorConfig
  receipt: LotoReceipt
  onPrinterChange: (ok: boolean) => void
  onDone: () => void
}) {
  const [printed, setPrinted] = useState(receipt.printed)
  const [printing, setPrinting] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(
    receipt.printed ? { tone: 'success', title: 'Ticket accepté', detail: 'Le ticket a été imprimé. Remettez-le au client.' } : null,
  )
  const date = receipt.soldAt.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

  const reprint = () => {
    setPrinting(true)
    setTimeout(() => {
      setPrinting(false)
      setPrinted(true)
      onPrinterChange(true)
      setNotice({ tone: 'success', title: 'Ticket imprimé', detail: 'Remettez le ticket au client.' })
    }, 1200)
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <AppBar title="Ticket LOTO" subtitle={printed ? 'Imprimé' : 'Enregistré · non imprimé'} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {!printed && (
          <p className="flex items-start gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground" role="alert">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            Ticket enregistré mais imprimante sans papier. Rechargez le papier puis imprimez. Ne revendez pas ce ticket.
          </p>
        )}
        <div className="mx-auto flex w-full max-w-xs flex-col gap-1 bg-card px-4 py-3 font-mono text-xs leading-relaxed shadow-sm">
          <p className="text-center font-bold">{operator.name}</p>
          <p className="text-center font-bold">{receipt.lottery.name.toUpperCase()}</p>
          <p className="text-center">TIRAGE {receipt.lottery.drawTime}</p>
          <p className="text-center">{receipt.reference}</p>
          <hr className="my-1 border-dashed border-ink" />
          {receipt.lines.map((line) => (
            <div key={line.id} className="flex flex-col">
              <p className="font-bold">
                {line.gameName} {line.formula}
                {line.drawLabel ? ` · ${line.drawLabel.toUpperCase()}` : ''}
              </p>
              <p className="flex justify-between gap-2">
                <span>{lineSummary(line)}</span>
                <span>{formatAmount(line.price)}</span>
              </p>
            </div>
          ))}
          <hr className="my-1 border-dashed border-ink" />
          <p className="flex justify-between font-bold">
            <span>TOTAL</span>
            <span>
              {formatAmount(receipt.total)} {operator.currency}
            </span>
          </p>
          {receipt.phone && <p>CLIENT : {receipt.phone}</p>}
          <p>DATE : {date}</p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 border-t border-border bg-card p-3">
        {printed ? (
          <PosButton className="flex-1" onClick={onDone}>
            Nouveau ticket
          </PosButton>
        ) : (
          <PosButton className="flex-1" onClick={reprint} disabled={printing}>
            {printing ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Printer className="size-5" aria-hidden />}
            Imprimer
          </PosButton>
        )}
      </div>
      {notice && <NoticeDialog notice={notice} onOk={() => setNotice(null)} />}
    </div>
  )
}

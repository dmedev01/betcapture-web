'use client'

import { CircleAlert, CircleCheck, CloudOff, Loader2, Printer, RotateCcw, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { formatTicketNumber } from '@/lib/format'
import type { OperatorConfig } from '@/lib/operators'
import type { BetLine, Scenario, SoldTicket } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { Money, PosButton } from './primitives'
import { PrintedTicket } from './printed-ticket'

type Phase =
  | 'sending'
  | 'verifying'
  | 'printing'
  | 'printer-error'
  | 'done'
  | 'rejected-balance'
  | 'rejected-closed'
  | 'not-placed'

function newTicketNumber() {
  return `4512${Math.floor(10000000 + Math.random() * 89999999)}`
}

export function TransactionDialog({
  operator,
  lines,
  phone,
  scenario,
  availableCredit,
  onCommitted,
  onPrinterChange,
  onFinish,
  onBackToTicket,
}: {
  operator: OperatorConfig
  lines: BetLine[]
  phone?: string
  scenario: Scenario
  availableCredit: number
  onCommitted: (ticket: SoldTicket) => void
  onPrinterChange: (ok: boolean) => void
  onFinish: () => void
  onBackToTicket: () => void
}) {
  const total = lines.reduce((s, l) => s + l.stake, 0)
  const [phase, setPhase] = useState<Phase>('sending')
  const [ticket, setTicket] = useState<SoldTicket | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [reprinting, setReprinting] = useState(false)
  const committed = useRef(false)

  const commit = () => {
    if (committed.current) return ticket
    committed.current = true
    const t: SoldTicket = { number: newTicketNumber(), lines, total, soldAt: new Date(), phone }
    setTicket(t)
    onCommitted(t)
    return t
  }

  useEffect(() => {
    if (phase !== 'sending') return
    const effective: Scenario = total > availableCredit ? 'rejected-balance' : scenario
    const id = setTimeout(() => {
      if (effective === 'rejected-balance') return setPhase('rejected-balance')
      if (effective === 'rejected-closed') return setPhase('rejected-closed')
      if (effective === 'network-landed' || effective === 'network-lost') return setPhase('verifying')
      commit()
      setPhase('printing')
    }, 1400)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, attempt])

  useEffect(() => {
    if (phase === 'verifying') {
      const id = setTimeout(() => {
        if (scenario === 'network-landed') {
          commit()
          setPhase('printing')
        } else setPhase('not-placed')
      }, 2200)
      return () => clearTimeout(id)
    }
    if (phase === 'printing') {
      const id = setTimeout(() => {
        if (scenario === 'printer-paper' && !reprinting) {
          onPrinterChange(false)
          setPhase('printer-error')
        } else {
          onPrinterChange(true)
          setPhase('done')
        }
      }, 1300)
      return () => clearTimeout(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const retry = () => {
    setAttempt((a) => a + 1)
    setPhase('sending')
  }

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-card" role="dialog" aria-modal aria-live="assertive" aria-label="Validation du ticket">
      <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
        <span className="text-sm font-semibold">
          {lines.length} pari{lines.length > 1 ? 's' : ''}
        </span>
        <Money value={total} currency={operator.currency} className="text-xl" />
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {phase === 'sending' && (
          <Status tone="neutral" icon={<Loader2 className="size-10 animate-spin" aria-hidden />} title="Envoi au serveur…">
            Ne remettez rien au client. Le ticket n’est pas encore vendu.
          </Status>
        )}
        {phase === 'verifying' && (
          <Status tone="warning" icon={<CloudOff className="size-10" aria-hidden />} title="Connexion perdue">
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Vérification auprès du serveur : le pari a-t-il été reçu ?
            </span>
            <span className="mt-1 block">N’annulez pas et ne revendez pas ce pari.</span>
          </Status>
        )}
        {phase === 'printing' && (
          <Status tone="success" icon={<Printer className="size-10" aria-hidden />} title="Accepté · impression…">
            Pari enregistré par le serveur{ticket ? ` sous le n° ${formatTicketNumber(ticket.number)}` : ''}.
          </Status>
        )}
        {phase === 'printer-error' && ticket && (
          <Status tone="warning" icon={<Printer className="size-10" aria-hidden />} title="Imprimante : plus de papier">
            <span className="block font-semibold text-foreground">Le pari est bien enregistré et débité.</span>
            Remplacez le rouleau, fermez le capot, puis réimprimez. Ne refaites pas le pari.
          </Status>
        )}
        {phase === 'rejected-balance' && (
          <Status tone="danger" icon={<CircleAlert className="size-10" aria-hidden />} title="Refusé : crédit insuffisant">
            Crédit disponible <b className="font-mono">{availableCredit.toLocaleString('fr-FR')}</b> pour un ticket de{' '}
            <b className="font-mono">{total.toLocaleString('fr-FR')}</b>. Aucun montant débité. Faites un versement ou réduisez le ticket.
          </Status>
        )}
        {phase === 'rejected-closed' && (
          <Status tone="danger" icon={<CircleAlert className="size-10" aria-hidden />} title="Refusé : course fermée">
            Le départ de {lines[0]?.raceLabel} a été donné. Aucun montant débité. Rendez l’argent ou modifiez le ticket.
          </Status>
        )}
        {phase === 'not-placed' && (
          <Status tone="danger" icon={<CloudOff className="size-10" aria-hidden />} title="Pari non enregistré">
            Le serveur confirme n’avoir rien reçu. Aucun montant débité. Vous pouvez renvoyer le ticket.
          </Status>
        )}
        {phase === 'done' && ticket && (
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-2 rounded-lg bg-success px-3 py-2 text-success-foreground">
              <CircleCheck className="size-6 shrink-0" aria-hidden />
              <div>
                <p className="font-bold leading-tight">Ticket vendu et imprimé</p>
                <p className="text-xs opacity-90">Remettez le ticket au client.</p>
              </div>
            </div>
            <PrintedTicket ticket={ticket} operator={operator} />
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t border-border p-3">
        {phase === 'done' && (
          <PosButton className="w-full" onClick={onFinish}>
            Nouveau pari
          </PosButton>
        )}
        {phase === 'printer-error' && (
          <PosButton
            className="w-full"
            onClick={() => {
              setReprinting(true)
              setPhase('printing')
            }}
          >
            <RotateCcw className="size-5" aria-hidden />
            Réimprimer le ticket
          </PosButton>
        )}
        {phase === 'not-placed' && (
          <>
            <PosButton className="w-full" onClick={retry}>
              <RotateCcw className="size-5" aria-hidden />
              Renvoyer le ticket
            </PosButton>
            <PosButton variant="outline" className="w-full" onClick={onBackToTicket}>
              Retour au ticket
            </PosButton>
          </>
        )}
        {(phase === 'rejected-balance' || phase === 'rejected-closed') && (
          <PosButton variant="ink" className="w-full" onClick={onBackToTicket}>
            Modifier le ticket
          </PosButton>
        )}
        {(phase === 'sending' || phase === 'verifying' || phase === 'printing') && (
          <p className="flex h-14 items-center justify-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4" aria-hidden />
            Transaction signée · attente du serveur
          </p>
        )}
      </div>
    </div>
  )
}

function Status({
  tone,
  icon,
  title,
  children,
}: {
  tone: 'neutral' | 'success' | 'warning' | 'danger'
  icon: ReactNode
  title: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <span
        className={cn(
          'flex size-20 items-center justify-center rounded-full',
          tone === 'neutral' && 'bg-secondary text-foreground',
          tone === 'success' && 'bg-success text-success-foreground',
          tone === 'warning' && 'bg-accent text-accent-foreground',
          tone === 'danger' && 'bg-destructive text-destructive-foreground',
        )}
      >
        {icon}
      </span>
      <h2 className="text-xl font-bold text-balance">{title}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{children}</p>
    </div>
  )
}

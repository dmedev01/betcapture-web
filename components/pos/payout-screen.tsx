'use client'

import { CircleAlert, CircleCheck, Clock, Loader2, ScanLine, ShieldCheck, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatTicketNumber } from '@/lib/format'
import { DEMO_TICKETS, lookupTicket, type WinningLookup } from '@/lib/mock-data'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, Keypad, Money, PosButton } from './primitives'

type Phase = 'input' | 'checking' | 'result' | 'otp' | 'paying' | 'paid' | 'offline'

export function PayoutScreen({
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
  const [digits, setDigits] = useState(prefill ?? '')
  const [phase, setPhase] = useState<Phase>('input')
  const [result, setResult] = useState<WinningLookup | null>(null)
  const [otp, setOtp] = useState('')

  useEffect(() => {
    if (prefill) {
      setDigits(prefill)
      setPhase('input')
      setResult(null)
    }
  }, [prefill])

  const offline = scenario === 'network-lost' || scenario === 'network-landed'

  useEffect(() => {
    if (phase === 'checking') {
      const id = setTimeout(() => {
        if (offline) return setPhase('offline')
        setResult(lookupTicket(digits))
        setPhase('result')
      }, 1100)
      return () => clearTimeout(id)
    }
    if (phase === 'paying') {
      const id = setTimeout(() => {
        if (result?.status === 'winner') onPaid(result.amount)
        setPhase('paid')
      }, 1300)
      return () => clearTimeout(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase])

  const reset = () => {
    setDigits('')
    setOtp('')
    setResult(null)
    setPhase('input')
  }
  const scan = () => {
    setDigits(DEMO_TICKETS[0].number)
    setPhase('checking')
  }
  const needsOtp = result?.status === 'winner' && result.amount > operator.limits.otpPayoutAbove

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Ticket gagnant" subtitle="Scanner ou saisir le n° du ticket" onBack={onBack} />

      {phase === 'input' && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <PosButton variant="ink" className="w-full" onClick={scan}>
            <ScanLine className="size-6" aria-hidden />
            Scanner le code-barres
          </PosButton>
          <div className="flex flex-col gap-1">
            <span id="ticket-num-label" className="text-xs font-semibold text-muted-foreground">
              Ou saisir le numéro (12 chiffres)
            </span>
            <output
              aria-labelledby="ticket-num-label"
              className="flex h-14 items-center justify-center rounded-lg border-2 border-ink bg-card font-mono text-2xl font-bold tracking-wider tabular"
            >
              {digits ? formatTicketNumber(digits) : <span className="text-muted-foreground">____-____-____</span>}
            </output>
          </div>
          <Keypad
            onDigit={(d) => setDigits((v) => (v + d).slice(0, 12))}
            onDelete={() => setDigits((v) => v.slice(0, -1))}
            onClear={() => setDigits('')}
          />
          <PosButton className="mt-auto w-full" disabled={digits.length !== 12} onClick={() => setPhase('checking')}>
            Vérifier le ticket
          </PosButton>
        </div>
      )}

      {phase === 'checking' && (
        <Center>
          <Loader2 className="size-10 animate-spin" aria-hidden />
          <p className="text-lg font-bold">Vérification…</p>
          <p className="font-mono text-sm">{formatTicketNumber(digits)}</p>
        </Center>
      )}

      {phase === 'offline' && (
        <Footer
          actions={
            <>
              <PosButton className="w-full" onClick={() => setPhase('checking')}>
                Réessayer
              </PosButton>
              <PosButton variant="outline" className="w-full" onClick={reset}>
                Autre ticket
              </PosButton>
            </>
          }
        >
          <Center>
            <Badge tone="warning" icon={<CircleAlert className="size-9" aria-hidden />} />
            <p className="text-xl font-bold">Serveur injoignable</p>
            <p className="text-sm text-muted-foreground text-pretty">
              Impossible de vérifier le ticket. Ne payez jamais sans confirmation du serveur.
            </p>
          </Center>
        </Footer>
      )}

      {phase === 'result' && result && (
        <Footer
          actions={
            result.status === 'winner' ? (
              <>
                <PosButton className="w-full text-lg" onClick={() => setPhase(needsOtp ? 'otp' : 'paying')}>
                  Payer <Money value={result.amount} currency={operator.currency} />
                </PosButton>
                <PosButton variant="outline" className="w-full" onClick={reset}>
                  Annuler
                </PosButton>
              </>
            ) : (
              <PosButton variant="ink" className="w-full" onClick={reset}>
                Ticket suivant
              </PosButton>
            )
          }
        >
          <ResultView result={result} digits={digits} operator={operator} needsOtp={needsOtp} />
        </Footer>
      )}

      {phase === 'otp' && result?.status === 'winner' && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <div className="flex items-start gap-2 rounded-lg bg-accent/25 p-3 text-sm">
            <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
            <p>
              Paiement supérieur à {operator.limits.otpPayoutAbove.toLocaleString('fr-FR')} : saisissez le code à 6 chiffres envoyé par SMS au
              superviseur.
            </p>
          </div>
          <output className="flex h-14 items-center justify-center gap-2 rounded-lg border-2 border-ink bg-card font-mono text-2xl font-bold tracking-[0.5em]">
            {otp.padEnd(6, '·')}
          </output>
          <Keypad onDigit={(d) => setOtp((v) => (v + d).slice(0, 6))} onDelete={() => setOtp((v) => v.slice(0, -1))} onClear={() => setOtp('')} />
          <PosButton className="mt-auto w-full" disabled={otp.length !== 6} onClick={() => setPhase('paying')}>
            Confirmer et payer <Money value={result.amount} />
          </PosButton>
        </div>
      )}

      {phase === 'paying' && (
        <Center>
          <Loader2 className="size-10 animate-spin" aria-hidden />
          <p className="text-lg font-bold">Enregistrement du paiement…</p>
          <p className="text-sm text-muted-foreground">Ne remettez pas encore l’argent.</p>
        </Center>
      )}

      {phase === 'paid' && result?.status === 'winner' && (
        <Footer
          actions={
            <PosButton className="w-full" onClick={reset}>
              Ticket suivant
            </PosButton>
          }
        >
          <Center>
            <Badge tone="success" icon={<CircleCheck className="size-9" aria-hidden />} />
            <p className="text-sm font-semibold">Paiement confirmé · reçu imprimé</p>
            <p className="text-sm text-muted-foreground">Remettez au client</p>
            <Money value={result.amount} currency={operator.currency} className="text-4xl" />
            <p className="font-mono text-xs text-muted-foreground">{formatTicketNumber(digits)}</p>
          </Center>
        </Footer>
      )}
    </div>
  )
}

function ResultView({
  result,
  digits,
  operator,
  needsOtp,
}: {
  result: WinningLookup
  digits: string
  operator: OperatorConfig
  needsOtp: boolean
}) {
  const num = <p className="font-mono text-xs text-muted-foreground">{formatTicketNumber(digits)}</p>
  if (result.status === 'winner')
    return (
      <div className="flex flex-col gap-3 p-4">
        <div className="flex flex-col items-center gap-1 rounded-xl bg-success p-4 text-success-foreground">
          <span className="text-sm font-bold uppercase tracking-wide">Gagnant · à payer</span>
          <Money value={result.amount} currency={operator.currency} className="text-4xl" />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted-foreground">Course</dt>
          <dd className="font-medium">{result.race}</dd>
          <dt className="text-muted-foreground">Pari</dt>
          <dd className="font-medium">{result.bet}</dd>
          <dt className="text-muted-foreground">Vendu</dt>
          <dd className="font-medium">
            {result.soldAt} · {result.soldBy}
          </dd>
        </dl>
        {needsOtp && (
          <p className="flex items-center gap-2 rounded-md bg-accent/25 px-2 py-1.5 text-xs font-semibold">
            <ShieldCheck className="size-4" aria-hidden /> Code OTP superviseur requis
          </p>
        )}
        {num}
      </div>
    )
  if (result.status === 'loser')
    return (
      <Center>
        <Badge tone="neutral" icon={<XCircle className="size-9" aria-hidden />} />
        <p className="text-xl font-bold">Ticket perdant</p>
        <p className="text-sm text-muted-foreground">
          {result.race}
          <br />
          {result.bet}
        </p>
        <p className="font-semibold">Aucun paiement.</p>
        {num}
      </Center>
    )
  if (result.status === 'paid')
    return (
      <Center>
        <Badge tone="danger" icon={<CircleAlert className="size-9" aria-hidden />} />
        <p className="text-xl font-bold">Déjà payé</p>
        <p className="text-sm text-muted-foreground text-pretty">
          <Money value={result.amount} currency={operator.currency} /> payé le {result.paidAt} par l’agent {result.paidBy}. Ne payez pas une seconde
          fois.
        </p>
        {num}
      </Center>
    )
  if (result.status === 'pending')
    return (
      <Center>
        <Badge tone="warning" icon={<Clock className="size-9" aria-hidden />} />
        <p className="text-xl font-bold">Résultat pas encore connu</p>
        <p className="text-sm text-muted-foreground">
          {result.race} · départ {result.startsAt}. Revenez après l’arrivée officielle.
        </p>
        {num}
      </Center>
    )
  return (
    <Center>
      <Badge tone="danger" icon={<XCircle className="size-9" aria-hidden />} />
      <p className="text-xl font-bold">Ticket introuvable</p>
      <p className="text-sm text-muted-foreground">Vérifiez le numéro saisi ou scannez à nouveau.</p>
      {num}
    </Center>
  )
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">{children}</div>
}

function Badge({ tone, icon }: { tone: 'success' | 'warning' | 'danger' | 'neutral'; icon: React.ReactNode }) {
  return (
    <span
      className={cn(
        'flex size-16 items-center justify-center rounded-full',
        tone === 'success' && 'bg-success text-success-foreground',
        tone === 'warning' && 'bg-accent text-accent-foreground',
        tone === 'danger' && 'bg-destructive text-destructive-foreground',
        tone === 'neutral' && 'bg-secondary text-foreground',
      )}
    >
      {icon}
    </span>
  )
}

function Footer({ children, actions }: { children: React.ReactNode; actions: React.ReactNode }) {
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      <div className="flex shrink-0 flex-col gap-2 border-t border-border p-3">{actions}</div>
    </>
  )
}

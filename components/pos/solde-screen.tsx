'use client'

import { ChevronRight, CircleCheck, Info, Loader2, Printer, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatAmount } from '@/lib/format'
import { RACES, type RaceSales } from '@/lib/mock-data'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, PosButton } from './primitives'

type Step = { name: 'product' } | { name: 'question' } | { name: 'byRace' } | { name: 'byDay' }
type Outcome =
  | { kind: 'amount'; amount: number; scope: string }
  | { kind: 'error'; message: string }

const TODAY_RACES = RACES.filter((r) => r.reunion === 1)

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const frDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR')
}

function MenuList({ items }: { items: { label: string; onClick: () => void; soon?: boolean }[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item) => (
        <li key={item.label}>
          <button
            type="button"
            onClick={item.onClick}
            className={cn(
              'flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 text-left text-sm font-bold active:bg-secondary',
              item.soon && 'text-muted-foreground',
            )}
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
  )
}

export function SoldeScreen({
  operator,
  raceSales,
  scenario,
  onBack,
}: {
  operator: OperatorConfig
  raceSales: RaceSales
  scenario: Scenario
  onBack: () => void
}) {
  const [step, setStep] = useState<Step>({ name: 'product' })
  const [notice, setNotice] = useState<string | null>(null)
  const [raceNumber, setRaceNumber] = useState('')
  const [day, setDay] = useState(todayIso)
  const [busy, setBusy] = useState(false)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [printing, setPrinting] = useState<'idle' | 'printing' | 'done'>('idle')

  const todayRaces = TODAY_RACES

  useEffect(() => {
    if (!busy) return
    const id = setTimeout(() => {
      setBusy(false)
      if (scenario === 'network-lost') {
        setOutcome({ kind: 'error', message: 'Le serveur n’a pas répondu. Vérifiez le réseau et réessayez.' })
        return
      }
      if (step.name === 'byRace') {
        const race = todayRaces.find((r) => r.course === Number(raceNumber))
        if (!race) {
          setOutcome({ kind: 'error', message: `Aucune course n° ${raceNumber} aujourd’hui.` })
          return
        }
        setOutcome({ kind: 'amount', amount: raceSales[race.id]?.sales ?? 0, scope: `${race.id} · ${race.name}` })
        return
      }
      if (day > todayIso()) {
        setOutcome({ kind: 'error', message: 'La date ne peut pas être dans le futur.' })
        return
      }
      const amount =
        day === todayIso()
          ? Object.values(raceSales).reduce((s, r) => s + r.sales, 0)
          : (Number(day.replaceAll('-', '')) % 97) * 1500 + 52000
      setOutcome({ kind: 'amount', amount, scope: `Journée du ${frDate(day)}` })
    }, 900)
    return () => clearTimeout(id)
  }, [busy, scenario, step.name, raceNumber, day, raceSales, todayRaces])

  useEffect(() => {
    if (printing !== 'printing') return
    const id = setTimeout(() => setPrinting('done'), 1200)
    return () => clearTimeout(id)
  }, [printing])

  const closeOutcome = () => {
    setOutcome(null)
    setPrinting('idle')
  }

  if (step.name === 'product') {
    const items = [
      ...(operator.products.includes('HORSE') ? [{ label: 'SOLDE PMU', onClick: () => setStep({ name: 'question' }) }] : []),
      ...(operator.products.includes('LUCKY')
        ? [{ label: 'MILLIONNAIRE', soon: true, onClick: () => setNotice('Le solde MILLIONNAIRE n’est pas encore disponible.') }]
        : []),
    ]
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Solde" subtitle="Choisissez un produit" onBack={onBack} />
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

  if (step.name === 'question') {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Solde PMU" subtitle="Caisse · Solde" onBack={() => setStep({ name: 'product' })} />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3">
          <MenuList
            items={[
              { label: 'SOLDE PAR COURSE', onClick: () => setStep({ name: 'byRace' }) },
              { label: 'SOLDE PAR JOUR', onClick: () => setStep({ name: 'byDay' }) },
            ]}
          />
        </div>
        <div className="shrink-0 border-t border-border p-3">
          <PosButton variant="outline" className="w-full" onClick={() => setStep({ name: 'product' })}>
            Précédent
          </PosButton>
        </div>
      </div>
    )
  }

  const byRace = step.name === 'byRace'
  const canSubmit = !busy && (byRace ? raceNumber.trim() !== '' : day !== '')
  const back = () => {
    closeOutcome()
    setStep({ name: 'question' })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title={byRace ? 'Solde par course' : 'Solde par jour'} subtitle="Solde PMU" onBack={back} />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
        {byRace ? (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Numéro course</span>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={2}
                value={raceNumber}
                disabled={busy}
                onChange={(e) => {
                  setRaceNumber(e.target.value.replace(/\D/g, ''))
                  closeOutcome()
                }}
                placeholder="Ex. 4"
                className="h-14 rounded-xl border-2 border-border bg-card px-4 font-mono text-2xl font-bold tabular outline-none focus:border-ink"
              />
            </label>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">Courses du jour</span>
              <div className="flex flex-wrap gap-2">
                {todayRaces.map((r) => {
                  const active = raceNumber === String(r.course)
                  return (
                    <button
                      key={r.id}
                      type="button"
                      disabled={busy}
                      aria-pressed={active}
                      onClick={() => {
                        setRaceNumber(String(r.course))
                        closeOutcome()
                      }}
                      className={cn(
                        'flex min-h-11 flex-col items-start justify-center rounded-lg border px-3 text-left',
                        active ? 'border-ink bg-ink text-background' : 'border-border bg-card',
                      )}
                    >
                      <span className="text-sm font-bold">C{r.course}</span>
                      <span className={cn('text-[11px]', active ? 'opacity-80' : 'text-muted-foreground')}>{r.depart}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        ) : (
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Date</span>
            <input
              type="date"
              value={day}
              max={todayIso()}
              disabled={busy}
              onChange={(e) => {
                setDay(e.target.value)
                closeOutcome()
              }}
              className="h-14 rounded-xl border-2 border-border bg-card px-4 font-mono text-lg font-bold outline-none focus:border-ink"
            />
          </label>
        )}

        {outcome?.kind === 'amount' && (
          <section aria-live="polite" aria-label="Solde" className="flex flex-col gap-1 rounded-xl bg-primary p-4 text-primary-foreground">
            <p className="text-sm font-semibold opacity-90">Solde total · {outcome.scope}</p>
            <p className="font-mono text-4xl font-bold leading-none tabular">
              {formatAmount(outcome.amount)}
              <span className="ml-1.5 text-base font-semibold opacity-80">{operator.currency}</span>
            </p>
            <div className="mt-3 flex items-center gap-2">
              <PosButton
                variant="outline"
                className="flex-1 border-primary-foreground bg-primary text-primary-foreground"
                disabled={printing === 'printing'}
                onClick={() => setPrinting('printing')}
              >
                {printing === 'printing' ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Printer className="size-5" aria-hidden />}
                Imprimer
              </PosButton>
            </div>
            {printing === 'done' && (
              <p className="mt-2 flex items-center gap-2 text-sm font-semibold">
                <CircleCheck className="size-4" aria-hidden /> Solde imprimé
              </p>
            )}
          </section>
        )}

        {outcome?.kind === 'error' && (
          <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">
            <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {outcome.message}
          </p>
        )}
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border p-3">
        <PosButton variant="outline" disabled={busy} onClick={back}>
          Précédent
        </PosButton>
        <PosButton
          disabled={!canSubmit}
          onClick={() => {
            closeOutcome()
            setBusy(true)
          }}
        >
          {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {busy ? 'En cours…' : 'Valider'}
        </PosButton>
      </div>
    </div>
  )
}

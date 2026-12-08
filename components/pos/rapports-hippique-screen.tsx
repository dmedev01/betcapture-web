'use client'

import { ChevronRight, CircleCheck, Loader2, Printer, XCircle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { formatAmount } from '@/lib/format'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, PosButton } from './primitives'
import { MenuList } from './solde-screen'

type RapportRace = { course: number; name: string; depart: string }
type Report = { race: RapportRace; dayIso: string; arrivee: number[]; rows: { label: string; detail: string; amount: number }[] }

type Step =
  | { name: 'chooser' }
  | { name: 'byRace' }
  | { name: 'byDay' }
  | { name: 'dayList'; races: RapportRace[]; dayIso: string }
  | { name: 'ticket'; report: Report; from: Step }

const PRIX = ['Prix de Bamako', 'Prix du Niger', 'Prix de Ségou', 'Prix de Kayes', 'Prix de Mopti', 'Prix de Sikasso', 'Prix de Gao', 'Prix de Tombouctou']

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const frDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR')
}

const seedOf = (iso: string, course: number) => Number(iso.replaceAll('-', '')) % 89 + course * 17

function racesWithRapport(dayIso: string): RapportRace[] {
  const count = dayIso === todayIso() ? 2 : 6 + (Number(dayIso.slice(-2)) % 3)
  return Array.from({ length: count }, (_, i) => ({
    course: i + 1,
    name: PRIX[(seedOf(dayIso, i + 1) + i) % PRIX.length],
    depart: `${String(11 + i).padStart(2, '0')}:${i % 2 ? '45' : '15'}`,
  }))
}

function buildReport(race: RapportRace, dayIso: string): Report {
  const seed = seedOf(dayIso, race.course)
  const arrivee: number[] = []
  for (let k = 0; arrivee.length < 5; k++) {
    const n = ((seed * (k + 3) + k * 7) % 14) + 1
    if (!arrivee.includes(n)) arrivee.push(n)
  }
  const [a, b, c, d, e] = arrivee
  const base = 150 + (seed % 9) * 50
  return {
    race,
    dayIso,
    arrivee,
    rows: [
      { label: 'Simple gagnant', detail: `${a}`, amount: base },
      { label: 'Simple placé', detail: `${a}`, amount: Math.round(base * 0.45 / 10) * 10 },
      { label: 'Simple placé', detail: `${b}`, amount: Math.round(base * 0.7 / 10) * 10 },
      { label: 'Simple placé', detail: `${c}`, amount: Math.round(base * 0.9 / 10) * 10 },
      { label: 'Couplé gagnant', detail: `${a}-${b}`, amount: base * 6 },
      { label: 'Tiercé ordre', detail: `${a}-${b}-${c}`, amount: base * 38 },
      { label: 'Tiercé désordre', detail: `${a}-${b}-${c}`, amount: base * 7 },
      { label: 'Quarté+ ordre', detail: `${a}-${b}-${c}-${d}`, amount: base * 210 },
      { label: 'Quinté+ ordre', detail: `${a}-${b}-${c}-${d}-${e}`, amount: base * 1460 },
    ],
  }
}

type Request = { kind: 'race'; course: string } | { kind: 'day'; dayIso: string } | { kind: 'pick'; race: RapportRace; dayIso: string; from: Step }

export function RapportsHippiqueScreen({
  operator,
  scenario,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  onBack: () => void
}) {
  const [step, setStep] = useState<Step>({ name: 'chooser' })
  const [raceNumber, setRaceNumber] = useState('')
  const [day, setDay] = useState(todayIso)
  const [request, setRequest] = useState<Request | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [printing, setPrinting] = useState<'idle' | 'printing' | 'done'>('idle')
  const busy = request !== null

  const go = (next: Step) => {
    setError(null)
    setPrinting('idle')
    setStep(next)
  }

  useEffect(() => {
    if (!request) return
    const id = setTimeout(() => {
      setRequest(null)
      if (scenario === 'network-lost') {
        setError('Le serveur n’a pas répondu. Vérifiez le réseau et réessayez.')
        return
      }
      if (request.kind === 'pick') {
        go({ name: 'ticket', report: buildReport(request.race, request.dayIso), from: request.from })
        return
      }
      if (request.kind === 'race') {
        const race = racesWithRapport(todayIso()).find((r) => r.course === Number(request.course))
        if (!race) {
          setError(`Pas encore de rapport pour la course n° ${request.course}.`)
          return
        }
        go({ name: 'ticket', report: buildReport(race, todayIso()), from: { name: 'byRace' } })
        return
      }
      if (request.dayIso > todayIso()) {
        setError('Aucune course avec rapport pour cette date.')
        return
      }
      go({ name: 'dayList', races: racesWithRapport(request.dayIso), dayIso: request.dayIso })
    }, 900)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, scenario])

  useEffect(() => {
    if (printing !== 'printing') return
    const id = setTimeout(() => setPrinting('done'), 1200)
    return () => clearTimeout(id)
  }, [printing])

  const footer = (back: () => void, primary?: ReactNode) => (
    <div className={cn('shrink-0 border-t border-border p-3', primary && 'grid grid-cols-2 gap-2')}>
      <PosButton variant="outline" className={primary ? undefined : 'w-full'} disabled={busy || printing === 'printing'} onClick={back}>
        Précédent
      </PosButton>
      {primary}
    </div>
  )

  const errorBox = error && (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-destructive px-3 py-2 text-sm font-semibold text-destructive-foreground">
      <XCircle className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
    </p>
  )

  if (step.name === 'chooser')
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Rapports hippique" subtitle="Caisse" onBack={onBack} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <MenuList
            items={[
              { label: 'RAPPORT PAR COURSE', onClick: () => go({ name: 'byRace' }) },
              { label: 'RAPPORT PAR JOUR', onClick: () => go({ name: 'byDay' }) },
            ]}
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Arrivée officielle et rapports PMU des courses terminées, à imprimer pour vos clients.
          </p>
        </div>
        {footer(onBack)}
      </div>
    )

  if (step.name === 'ticket') {
    const { report } = step
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar
          title={`Rapport course ${report.race.course}`}
          subtitle={`${report.race.name} · ${frDate(report.dayIso)}`}
          onBack={() => go(step.from)}
        />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <section aria-label="Arrivée officielle" className="flex flex-col gap-2 rounded-xl bg-card p-3">
            <span className="text-xs font-semibold text-muted-foreground">Arrivée officielle</span>
            <ol className="flex gap-2">
              {report.arrivee.map((n, i) => (
                <li
                  key={n}
                  className={cn(
                    'flex size-12 flex-col items-center justify-center rounded-lg border-2 font-mono text-lg font-bold tabular',
                    i === 0 ? 'border-ink bg-ink text-background' : 'border-border',
                  )}
                >
                  <span className="sr-only">{i + 1}e : </span>
                  {n}
                </li>
              ))}
            </ol>
          </section>

          <article
            aria-label="Rapport imprimable"
            className="mx-auto flex w-full max-w-72 flex-col gap-1.5 bg-paper px-4 py-3 font-mono text-[11px] leading-snug text-ink shadow-md"
          >
            <header className="flex flex-col items-center border-b border-dashed border-ink/40 pb-2 text-center">
              <span className="font-bold">{operator.name}</span>
              <span className="font-bold">RAPPORTS PMU</span>
              <span>
                COURSE {report.race.course} · {frDate(report.dayIso)} {report.race.depart}
              </span>
            </header>
            <p className="border-b border-dashed border-ink/40 pb-1.5 text-center font-bold">
              ARRIVÉE : {report.arrivee.join(' - ')}
            </p>
            <p className="text-center">Rapports pour 100 {operator.currency}</p>
            <ul className="flex flex-col gap-1">
              {report.rows.map((r) => (
                <li key={`${r.label}-${r.detail}`} className="flex justify-between gap-2">
                  <span>
                    {r.label.toUpperCase()} <span className="font-bold">{r.detail}</span>
                  </span>
                  <span className="font-bold tabular">{formatAmount(r.amount)}</span>
                </li>
              ))}
            </ul>
          </article>

          {printing === 'done' && (
            <p role="status" className="flex items-center gap-2 rounded-lg bg-success px-3 py-2 text-sm font-semibold text-success-foreground">
              <CircleCheck className="size-5" aria-hidden /> Rapport imprimé
            </p>
          )}
        </div>
        {footer(
          () => go(step.from),
          <PosButton disabled={printing === 'printing'} onClick={() => setPrinting('printing')}>
            {printing === 'printing' ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Printer className="size-5" aria-hidden />}
            {printing === 'printing' ? 'Impression…' : 'Imprimer'}
          </PosButton>,
        )}
      </div>
    )
  }

  if (step.name === 'dayList')
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Rapport par jour" subtitle={`Journée du ${frDate(step.dayIso)}`} onBack={() => go({ name: 'byDay' })} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <span className="text-xs font-semibold text-muted-foreground">
            {step.races.length} courses avec rapport · choisissez une course
          </span>
          <ul className="flex flex-col gap-2">
            {step.races.map((race) => {
              const loading = request?.kind === 'pick' && request.race.course === race.course
              return (
                <li key={race.course}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setError(null)
                      setRequest({ kind: 'pick', race, dayIso: step.dayIso, from: step })
                    }}
                    className="flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 text-left active:bg-secondary disabled:opacity-60"
                  >
                    <span className="flex flex-col">
                      <span className="text-sm font-bold">Course {race.course}</span>
                      <span className="text-xs text-muted-foreground">
                        {race.name} · {race.depart}
                      </span>
                    </span>
                    {loading ? (
                      <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Chargement" />
                    ) : (
                      <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
          {errorBox}
        </div>
        {footer(() => go({ name: 'byDay' }))}
      </div>
    )

  const byRace = step.name === 'byRace'
  const finishedToday = racesWithRapport(todayIso())
  const canSubmit = !busy && (byRace ? raceNumber.trim() !== '' : day !== '')

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title={byRace ? 'Rapport par course' : 'Rapport par jour'} subtitle="Rapports hippique" onBack={() => go({ name: 'chooser' })} />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
        {byRace ? (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Numéro course</span>
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                value={raceNumber}
                disabled={busy}
                onChange={(e) => {
                  setRaceNumber(e.target.value.replace(/\D/g, ''))
                  setError(null)
                }}
                placeholder="Ex. 1"
                className="h-14 rounded-xl border-2 border-border bg-card px-4 font-mono text-2xl font-bold tabular outline-none focus:border-ink"
              />
            </label>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">Courses terminées aujourd’hui</span>
              <div className="flex flex-wrap gap-2">
                {finishedToday.map((r) => {
                  const active = raceNumber === String(r.course)
                  return (
                    <button
                      key={r.course}
                      type="button"
                      disabled={busy}
                      aria-pressed={active}
                      onClick={() => {
                        setRaceNumber(String(r.course))
                        setError(null)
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
                setError(null)
              }}
              className="h-14 rounded-xl border-2 border-border bg-card px-4 font-mono text-lg font-bold outline-none focus:border-ink"
            />
          </label>
        )}
        {errorBox}
      </div>
      {footer(
        () => go({ name: 'chooser' }),
        <PosButton
          disabled={!canSubmit}
          onClick={() => {
            setError(null)
            setRequest(byRace ? { kind: 'race', course: raceNumber } : { kind: 'day', dayIso: day })
          }}
        >
          {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {busy ? 'En cours…' : 'Valider'}
        </PosButton>,
      )}
    </div>
  )
}

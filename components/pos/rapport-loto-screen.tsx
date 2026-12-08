'use client'

import { ChevronRight, CircleCheck, Loader2, Printer, XCircle } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { formatAmount } from '@/lib/format'
import { LOTTERIES, type LotoLottery } from '@/lib/loto'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, PosButton } from './primitives'
import { MenuList } from './solde-screen'

type LotoDraw = { lottery: LotoLottery; time: string; key: string }
type Report = { draw: LotoDraw; dayIso: string; sets: number[][]; rows: { label: string; amount: number }[] }

type Step =
  | { name: 'chooser' }
  | { name: 'byDraw' }
  | { name: 'byDay' }
  | { name: 'dayList'; draws: LotoDraw[]; dayIso: string }
  | { name: 'ticket'; report: Report; from: Step }

const ODDS: Record<number, number> = { 1: 40, 2: 300, 3: 2500, 4: 10000, 5: 50000 }
const FLASH_TIMES_TODAY = ['09:00', '09:15', '09:30', '09:45']
const FLASH_TIMES = Array.from({ length: 8 }, (_, i) => `${String(9 + Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`)

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const frDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR')
}

function drawsWithRapport(dayIso: string): LotoDraw[] {
  const today = dayIso === todayIso()
  return LOTTERIES.flatMap((lottery) => {
    if (lottery.id === 'FLASH')
      return (today ? FLASH_TIMES_TODAY : FLASH_TIMES).map((time) => ({ lottery, time, key: `${lottery.id}-${time}` }))
    if (today && lottery.id === 'SOIR') return []
    return [{ lottery, time: lottery.drawTime, key: lottery.id }]
  })
}

function drawNumbers(seed: number, balls: number): number[] {
  const out: number[] = []
  for (let k = 0; out.length < 5; k++) {
    const n = ((seed * (k + 7) + k * 13) % balls) + 1
    if (!out.includes(n)) out.push(n)
  }
  return out
}

function buildReport(draw: LotoDraw, dayIso: string): Report {
  const seed = (Number(dayIso.replaceAll('-', '')) % 97) + draw.key.length * 11 + Number(draw.time.replace(/\D/g, '') || 0)
  const doubleDraw = draw.lottery.games.some((g) => g.numberOfDraws > 1)
  const sets = doubleDraw ? [drawNumbers(seed, draw.lottery.balls), drawNumbers(seed + 41, draw.lottery.balls)] : [drawNumbers(seed, draw.lottery.balls)]
  const rows = draw.lottery.games.map((g) => ({ label: g.name, amount: ODDS[g.base] * 100 }))
  return { draw, dayIso, sets, rows }
}

type Request = { kind: 'draw'; lottery: LotoLottery } | { kind: 'day'; dayIso: string } | { kind: 'pick'; draw: LotoDraw; dayIso: string; from: Step }

export function RapportLotoScreen({
  operator,
  scenario,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  onBack: () => void
}) {
  const [step, setStep] = useState<Step>({ name: 'chooser' })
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
        go({ name: 'ticket', report: buildReport(request.draw, request.dayIso), from: request.from })
        return
      }
      if (request.kind === 'draw') {
        const latest = drawsWithRapport(todayIso()).filter((d) => d.lottery.id === request.lottery.id).at(-1)
        if (!latest) {
          setError(`Pas encore de résultat pour ${request.lottery.name} aujourd’hui (tirage ${request.lottery.drawTime}).`)
          return
        }
        go({ name: 'ticket', report: buildReport(latest, todayIso()), from: { name: 'byDraw' } })
        return
      }
      if (request.dayIso > todayIso()) {
        setError('Aucun tirage avec résultat pour cette date.')
        return
      }
      go({ name: 'dayList', draws: drawsWithRapport(request.dayIso), dayIso: request.dayIso })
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

  const pickList = (entries: { key: string; title: string; detail: string; loading: boolean; onPick: () => void }[]) => (
    <ul className="flex flex-col gap-2">
      {entries.map((e) => (
        <li key={e.key}>
          <button
            type="button"
            disabled={busy}
            onClick={e.onPick}
            className="flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 text-left active:bg-secondary disabled:opacity-60"
          >
            <span className="flex flex-col">
              <span className="text-sm font-bold">{e.title}</span>
              <span className="text-xs text-muted-foreground">{e.detail}</span>
            </span>
            {e.loading ? (
              <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Chargement" />
            ) : (
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            )}
          </button>
        </li>
      ))}
    </ul>
  )

  if (step.name === 'chooser')
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Rapport loto" subtitle="Caisse" onBack={onBack} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <MenuList
            items={[
              { label: 'RAPPORT PAR TIRAGE', onClick: () => go({ name: 'byDraw' }) },
              { label: 'RAPPORT PAR JOUR', onClick: () => go({ name: 'byDay' }) },
            ]}
          />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Numéros tirés et rapports des tirages terminés, à imprimer pour vos clients.
          </p>
        </div>
        {footer(onBack)}
      </div>
    )

  if (step.name === 'ticket') {
    const { report } = step
    const double = report.sets.length > 1
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar
          title={`Résultat ${report.draw.lottery.name.split(' · ')[0]}`}
          subtitle={`Tirage ${report.draw.time} · ${frDate(report.dayIso)}`}
          onBack={() => go(step.from)}
        />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          {report.sets.map((set, i) => (
            <section key={i} aria-label={double ? `Tirage ${i + 1}` : 'Numéros tirés'} className="flex flex-col gap-2 rounded-xl bg-card p-3">
              <span className="text-xs font-semibold text-muted-foreground">{double ? `Tirage ${i + 1}` : 'Numéros tirés'}</span>
              <ol className="flex gap-2">
                {set.map((n, j) => (
                  <li
                    key={n}
                    className={cn(
                      'flex size-12 items-center justify-center rounded-full border-2 font-mono text-lg font-bold tabular',
                      j === 0 ? 'border-primary bg-primary text-primary-foreground' : 'border-border',
                    )}
                  >
                    <span className="sr-only">{j === 0 ? 'Premier sorti : ' : `${j + 1}e : `}</span>
                    {n}
                  </li>
                ))}
              </ol>
            </section>
          ))}

          <article
            aria-label="Rapport imprimable"
            className="mx-auto flex w-full max-w-72 flex-col gap-1.5 bg-paper px-4 py-3 font-mono text-[11px] leading-snug text-ink shadow-md"
          >
            <header className="flex flex-col items-center border-b border-dashed border-ink/40 pb-2 text-center">
              <span className="font-bold">{operator.name}</span>
              <span className="font-bold">RÉSULTATS {report.draw.lottery.name.split(' · ')[0].toUpperCase()}</span>
              <span>
                TIRAGE {report.draw.time} · {frDate(report.dayIso)}
              </span>
            </header>
            {report.sets.map((set, i) => (
              <p key={i} className="text-center font-bold">
                {double ? `T${i + 1} : ` : ''}
                {set.join(' - ')}
              </p>
            ))}
            <p className="border-t border-dashed border-ink/40 pt-1.5 text-center">Gains pour 100 {operator.currency} (direct)</p>
            <ul className="flex flex-col gap-1">
              {report.rows.map((r) => (
                <li key={r.label} className="flex justify-between gap-2">
                  <span>{r.label}</span>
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
            {step.draws.length} tirages avec résultat · choisissez un tirage
          </span>
          {pickList(
            step.draws.map((draw) => ({
              key: draw.key,
              title: draw.lottery.name,
              detail: `Tirage ${draw.time}`,
              loading: request?.kind === 'pick' && request.draw.key === draw.key,
              onPick: () => {
                setError(null)
                setRequest({ kind: 'pick', draw, dayIso: step.dayIso, from: step })
              },
            })),
          )}
          {errorBox}
        </div>
        {footer(() => go({ name: 'byDay' }))}
      </div>
    )

  if (step.name === 'byDraw')
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Rapport par tirage" subtitle="Dernier tirage terminé" onBack={() => go({ name: 'chooser' })} />
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
          <span className="text-xs font-semibold text-muted-foreground">Choisissez une loterie</span>
          {pickList(
            LOTTERIES.map((lottery) => ({
              key: lottery.id,
              title: lottery.name,
              detail: `Tirage ${lottery.drawTime}`,
              loading: request?.kind === 'draw' && request.lottery.id === lottery.id,
              onPick: () => {
                setError(null)
                setRequest({ kind: 'draw', lottery })
              },
            })),
          )}
          {errorBox}
        </div>
        {footer(() => go({ name: 'chooser' }))}
      </div>
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Rapport par jour" subtitle="Rapport loto" onBack={() => go({ name: 'chooser' })} />
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3">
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
        {errorBox}
      </div>
      {footer(
        () => go({ name: 'chooser' }),
        <PosButton
          disabled={busy || day === ''}
          onClick={() => {
            setError(null)
            setRequest({ kind: 'day', dayIso: day })
          }}
        >
          {busy && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {busy ? 'En cours…' : 'Valider'}
        </PosButton>,
      )}
    </div>
  )
}

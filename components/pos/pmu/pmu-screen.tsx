'use client'

import { CircleCheck, Clock, Minus, Plus, Receipt, TriangleAlert } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { GAMES, RACES, type Race } from '@/lib/mock-data'
import type { OperatorConfig } from '@/lib/operators'
import { FORMULA_LABEL, analyzeLine, canAddPlaceholder, type Slot } from '@/lib/pricing'
import type { BetLine } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, Money, PosButton } from '../primitives'
import { CombinationBar } from './combination-bar'
import { RunnerGrid } from './runner-grid'

const COEFS = [1, 2, 5, 10]

export function PmuScreen({
  operator,
  cart,
  onAdd,
  onOpenTicket,
  onBack,
}: {
  operator: OperatorConfig
  cart: BetLine[]
  onAdd: (line: BetLine) => void
  onOpenTicket: () => void
  onBack: () => void
}) {
  const [raceId, setRaceId] = useState('R1C4')
  const race = RACES.find((r) => r.id === raceId) as Race
  const [gameCode, setGameCode] = useState(race.games[0])
  const game = GAMES[gameCode]
  const [toutOrdre, setToutOrdre] = useState(false)
  const [line, setLine] = useState<Slot[]>([])
  const [coef, setCoef] = useState(1)
  const [lastAdded, setLastAdded] = useState<{ id: string; text: string } | null>(null)
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current)
  }, [])

  const effectiveRunners = race.runners.filter((r) => !r.scratched).length
  const analysis = useMemo(
    () => analyzeLine(game, line, toutOrdre, effectiveRunners),
    [game, line, toutOrdre, effectiveRunners],
  )
  const { formula, price } = analysis
  const champ = line.includes('X')

  const selectRace = (id: string) => {
    const next = RACES.find((r) => r.id === id) as Race
    setRaceId(id)
    if (!next.games.includes(gameCode)) setGameCode(next.games[0])
    setLine([])
  }
  const selectGame = (code: string) => {
    setGameCode(code)
    if (!GAMES[code].ordered) setToutOrdre(false)
    setLine([])
  }

  const toggleRunner = (num: number) => {
    setLine(line.includes(num) ? line.filter((s) => s !== num) : [...line, num])
  }
  const removeAt = (index: number) => setLine(line.filter((_, i) => i !== index))

  const stake = price.ok ? price.combinations * game.basePrice * coef : 0
  const cartFull = cart.length >= operator.limits.maxBetsPerTicket
  const overMax = stake > operator.limits.maxStake
  const closing = race.closesInMinutes <= 5
  const cartTotal = cart.reduce((s, l) => s + l.stake, 0)

  const add = () => {
    if (!price.ok || !formula || cartFull || overMax) return
    const id = `${Date.now()}`
    setLastAdded({
      id,
      text: `${game.short} · ${FORMULA_LABEL[formula]} · ${stake.toLocaleString('fr-FR')} ${operator.currency}`,
    })
    if (hideTimer.current) clearTimeout(hideTimer.current)
    hideTimer.current = setTimeout(() => setLastAdded(null), 3500)
    onAdd({
      id,
      raceId: race.id,
      raceLabel: `${race.id} ${race.name}`,
      gameCode: game.code,
      gameLabel: game.label,
      formula,
      toutOrdre,
      bases: analysis.bases,
      associates: analysis.associates,
      champTotal: formula === 'CHAMP_TOTAL',
      positions: analysis.positions,
      basePrice: game.basePrice,
      coef,
      combinations: price.combinations,
      stake,
    })
    setLine([])
    setCoef(1)
  }

  const selectedRunners = line
    .map((s, i) => ({ index: i, runner: s === 'X' ? null : race.runners.find((r) => r.num === s) }))
    .filter((e) => e.runner)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar
        title="PMU"
        subtitle={`${race.hippodrome} · ${race.discipline} · ${race.distance} m`}
        onBack={onBack}
        right={
          <button
            key={cart.length}
            type="button"
            onClick={onOpenTicket}
            aria-label={`Ticket : ${cart.length} pari${cart.length > 1 ? 's' : ''}, ${cartTotal.toLocaleString('fr-FR')} ${operator.currency}`}
            className={cn(
              'relative flex h-11 shrink-0 items-center gap-1.5 rounded-lg border-2 px-2',
              cart.length > 0
                ? 'animate-ticket-bump border-primary bg-primary text-primary-foreground active:opacity-90'
                : 'border-border text-muted-foreground active:bg-secondary',
            )}
          >
            <Receipt className="size-5" aria-hidden />
            <span className="flex flex-col items-start leading-none">
              <span className="text-[10px] font-semibold uppercase">Ticket {cart.length}/{operator.limits.maxBetsPerTicket}</span>
              <Money value={cartTotal} className="text-sm" />
            </span>
            {cart.length > 0 && (
              <span
                aria-hidden
                className="absolute -right-2 -top-2 flex size-5 items-center justify-center rounded-full border-2 border-card bg-accent font-mono text-[11px] font-bold text-accent-foreground"
              >
                {cart.length}
              </span>
            )}
          </button>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-2">
        <div className="flex shrink-0 flex-wrap gap-1.5 px-3 pt-2" role="tablist" aria-label="Courses">
          {RACES.map((r) => (
            <button
              key={r.id}
              type="button"
              role="tab"
              aria-selected={r.id === raceId}
              onClick={() => selectRace(r.id)}
              className={cn(
                'flex h-12 shrink-0 flex-col items-start justify-center rounded-lg border px-2.5 leading-tight',
                r.id === raceId ? 'border-ink bg-ink text-ink-foreground' : 'border-border bg-card',
              )}
            >
              <span className="font-mono text-sm font-bold">{r.id}</span>
              <span className={cn('text-[11px]', r.closesInMinutes <= 5 && r.id !== raceId && 'font-semibold text-destructive')}>
                {r.depart}
                {r.games.includes('QUINTE') && ' · Quinté+'}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 px-3">
          <p className="min-w-0 truncate text-sm font-semibold">{race.name}</p>
          <span
            className={cn(
              'flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold',
              closing ? 'bg-destructive text-destructive-foreground' : 'bg-secondary text-foreground',
            )}
          >
            <Clock className="size-3.5" aria-hidden />
            {closing ? `Fermeture ${race.closesInMinutes} min` : `Départ ${race.depart}`}
          </span>
        </div>

        <div className="flex shrink-0 flex-wrap gap-1.5 px-3" role="radiogroup" aria-label="Type de pari">
          {race.games.map((code) => (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={code === gameCode}
              onClick={() => selectGame(code)}
              className={cn(
                'h-11 shrink-0 rounded-lg px-3 text-sm font-bold',
                code === gameCode ? 'bg-primary text-primary-foreground' : 'border border-border bg-card',
              )}
            >
              {GAMES[code].short}
            </button>
          ))}
        </div>

        {game.ordered && (
          <label className="mx-3 flex h-10 shrink-0 items-center justify-between rounded-lg border border-border bg-card px-3 text-sm">
            <span>
              <span className="font-semibold">Tous ordres</span>
              <span className="text-muted-foreground"> · mise × {game.k === 3 ? 6 : game.k === 4 ? 24 : 120}</span>
            </span>
            <input
              type="checkbox"
              checked={toutOrdre}
              onChange={(e) => setToutOrdre(e.target.checked)}
              className="size-5 accent-[var(--primary)]"
            />
          </label>
        )}

        <CombinationBar
          k={game.k}
          line={line}
          formula={formula}
          canPlaceholder={canAddPlaceholder(game, line)}
          onPlaceholder={() => setLine([...line, 'X'])}
          onRemoveAt={removeAt}
          onBackspace={() => setLine(line.slice(0, -1))}
          onClear={() => setLine([])}
        />

        <RunnerGrid
          runners={race.runners}
          line={line}
          k={game.k}
          champ={champ}
          champTotal={formula === 'CHAMP_TOTAL'}
          onToggle={toggleRunner}
        />

        {selectedRunners.length > 0 && (
          <ul className="flex flex-col gap-0.5 px-3" aria-label="Chevaux choisis">
            {selectedRunners.map(({ index, runner }) => (
              <li key={runner!.num} className="flex items-center gap-2 text-xs">
                <span
                  className={cn(
                    'flex size-5 items-center justify-center rounded font-mono font-bold',
                    champ && index < game.k ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground',
                  )}
                >
                  {runner!.num}
                </span>
                <span className="truncate font-medium">{runner!.name}</span>
                <span className="ml-auto shrink-0 text-muted-foreground">{runner!.jockey}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div role="status" aria-live="polite" className="shrink-0">
        {lastAdded && (
          <div
            key={lastAdded.id}
            className="animate-added-in flex items-center gap-2 border-t border-primary bg-primary px-3 py-2 text-primary-foreground"
          >
            <CircleCheck className="size-5 shrink-0" aria-hidden />
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="text-sm font-bold">Ajouté au ticket</span>
              <span className="truncate text-xs opacity-90">{lastAdded.text}</span>
            </span>
            <button
              type="button"
              onClick={onOpenTicket}
              className="h-9 shrink-0 rounded-md border-2 border-primary-foreground px-3 text-sm font-bold active:opacity-80"
            >
              Voir
            </button>
          </div>
        )}
      </div>

      <footer className="flex shrink-0 flex-col gap-2 border-t border-border bg-card p-2.5">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            Mise <span className="font-mono font-semibold text-foreground">{game.basePrice}</span> ×
          </span>
          <div className="ml-auto flex items-center gap-1" role="group" aria-label="Multiplicateur">
            {COEFS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCoef(c)}
                aria-pressed={coef === c}
                className={cn(
                  'h-9 min-w-9 rounded-md px-1.5 font-mono text-sm font-bold',
                  coef === c ? 'bg-ink text-ink-foreground' : 'border border-border bg-card',
                )}
              >
                {c}
              </button>
            ))}
            <button
              type="button"
              aria-label="Diminuer"
              onClick={() => setCoef(Math.max(1, coef - 1))}
              className="flex size-9 items-center justify-center rounded-md border border-border"
            >
              <Minus className="size-4" aria-hidden />
            </button>
            <span className="w-7 text-center font-mono text-sm font-bold tabular" aria-live="polite">
              {coef}
            </span>
            <button
              type="button"
              aria-label="Augmenter"
              onClick={() => setCoef(Math.min(99, coef + 1))}
              className="flex size-9 items-center justify-center rounded-md border border-border"
            >
              <Plus className="size-4" aria-hidden />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-col" aria-live="polite">
            {price.ok && formula ? (
              <>
                <span className="text-xs text-muted-foreground">
                  {FORMULA_LABEL[formula]} · {price.combinations} comb. × {game.basePrice} × {coef}
                </span>
                <Money value={stake} currency={operator.currency} className={cn('text-2xl leading-tight', overMax && 'text-destructive')} />
              </>
            ) : (
              <span className="flex items-start gap-1.5 text-sm font-medium leading-snug">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-accent-foreground" aria-hidden />
                {price.ok ? 'Combinaison incomplète' : price.hint}
              </span>
            )}
            {overMax && <span className="text-xs font-semibold text-destructive">Mise max {operator.limits.maxStake.toLocaleString('fr-FR')}</span>}
            {cartFull && <span className="text-xs font-semibold text-destructive">Ticket plein</span>}
          </div>
          <PosButton onClick={add} disabled={!price.ok || !formula || cartFull || overMax} className="shrink-0 px-4">
            <Plus className="size-5" aria-hidden />
            Ajouter
          </PosButton>
        </div>
      </footer>
    </div>
  )
}

'use client'

import { Clock, Minus, Plus, Receipt, TriangleAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { GAMES, RACES, type Race } from '@/lib/mock-data'
import type { OperatorConfig } from '@/lib/operators'
import { FORMULA_LABEL, formulasFor, priceSelection, type Formula } from '@/lib/pricing'
import type { BetLine } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, Money, PosButton } from '../primitives'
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
  const [formula, setFormula] = useState<Formula>('UNITAIRE')
  const [toutOrdre, setToutOrdre] = useState(false)
  const [bases, setBases] = useState<number[]>([])
  const [associates, setAssociates] = useState<number[]>([])
  const [coef, setCoef] = useState(1)

  const isChamp = formula === 'CHAMP_PARTIEL' || formula === 'CHAMP_TOTAL'
  const effectiveRunners = race.runners.filter((r) => !r.scratched).length
  const pickingBase = isChamp && (formula === 'CHAMP_TOTAL' || bases.length < game.k - 1)

  const resetPicks = () => {
    setBases([])
    setAssociates([])
  }
  const selectRace = (id: string) => {
    const next = RACES.find((r) => r.id === id) as Race
    setRaceId(id)
    if (!next.games.includes(gameCode)) setGameCode(next.games[0])
    resetPicks()
  }
  const selectGame = (code: string) => {
    setGameCode(code)
    if (GAMES[code].k === 1) setFormula('UNITAIRE')
    if (!GAMES[code].ordered) setToutOrdre(false)
    resetPicks()
  }
  const selectFormula = (f: Formula) => {
    setFormula(f)
    resetPicks()
  }

  const toggleRunner = (num: number) => {
    if (bases.includes(num)) return setBases(bases.filter((n) => n !== num))
    if (associates.includes(num)) return setAssociates(associates.filter((n) => n !== num))
    if (pickingBase) {
      if (bases.length < game.k - 1) setBases([...bases, num])
      return
    }
    if (formula === 'UNITAIRE' && associates.length >= game.k) return
    setAssociates([...associates, num])
  }

  const price = useMemo(
    () => priceSelection(game, formula, { bases, associates }, toutOrdre, effectiveRunners),
    [game, formula, bases, associates, toutOrdre, effectiveRunners],
  )
  const stake = price.ok ? price.combinations * game.basePrice * coef : 0
  const cartFull = cart.length >= operator.limits.maxBetsPerTicket
  const overMax = stake > operator.limits.maxStake
  const closing = race.closesInMinutes <= 5
  const cartTotal = cart.reduce((s, l) => s + l.stake, 0)

  const add = () => {
    if (!price.ok || cartFull || overMax) return
    onAdd({
      id: `${Date.now()}`,
      raceId: race.id,
      raceLabel: `${race.id} ${race.name}`,
      gameCode: game.code,
      gameLabel: game.label,
      formula,
      toutOrdre,
      bases,
      associates,
      champTotal: formula === 'CHAMP_TOTAL',
      basePrice: game.basePrice,
      coef,
      combinations: price.combinations,
      stake,
    })
    resetPicks()
    setCoef(1)
  }

  const selectedRunners = [...bases, ...associates]
    .map((n) => race.runners.find((r) => r.num === n))
    .filter(Boolean)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar
        title="PMU"
        subtitle={`${race.hippodrome} · ${race.discipline} · ${race.distance} m`}
        onBack={onBack}
        right={
          <button
            type="button"
            onClick={onOpenTicket}
            className="relative mr-1 flex h-11 items-center gap-2 rounded-lg border-2 border-ink px-2.5 active:bg-secondary"
          >
            <Receipt className="size-5" aria-hidden />
            <span className="flex flex-col items-start leading-none">
              <span className="text-[10px] font-semibold uppercase">Ticket {cart.length}/{operator.limits.maxBetsPerTicket}</span>
              <Money value={cartTotal} className="text-sm" />
            </span>
          </button>
        }
      />

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pb-2">
        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto px-3 pt-2" role="tablist" aria-label="Courses">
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

        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto px-3" role="radiogroup" aria-label="Type de pari">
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

        {game.k > 1 && (
          <div className="flex flex-col gap-1.5 px-3">
            <div className="grid grid-cols-4 gap-1 rounded-lg bg-secondary p-1" role="radiogroup" aria-label="Formule">
              {formulasFor(game).map((f) => (
                <button
                  key={f}
                  type="button"
                  role="radio"
                  aria-checked={f === formula}
                  onClick={() => selectFormula(f)}
                  className={cn(
                    'h-10 rounded-md px-1 text-[11px] font-semibold leading-tight',
                    f === formula ? 'bg-card shadow-sm ring-1 ring-ink' : 'text-muted-foreground',
                  )}
                >
                  {FORMULA_LABEL[f]}
                </button>
              ))}
            </div>
            {game.ordered && (
              <label className="flex h-10 items-center justify-between rounded-lg border border-border bg-card px-3 text-sm">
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
          </div>
        )}

        {isChamp && (
          <p className="mx-3 rounded-md bg-accent/25 px-2 py-1.5 text-xs font-medium">
            {pickingBase
              ? formula === 'CHAMP_TOTAL'
                ? `Touchez la ou les bases (max ${game.k - 1}). Associés : tous les partants.`
                : `Touchez la base ${bases.length + 1}/${game.k - 1}, puis les associés.`
              : 'Bases fixées. Touchez les associés.'}
          </p>
        )}

        <RunnerGrid
          runners={race.runners}
          bases={bases}
          associates={associates}
          champTotal={formula === 'CHAMP_TOTAL'}
          onToggle={toggleRunner}
        />

        {selectedRunners.length > 0 && (
          <ul className="flex flex-col gap-0.5 px-3" aria-label="Chevaux choisis">
            {selectedRunners.map((r) => (
              <li key={r!.num} className="flex items-center gap-2 text-xs">
                <span
                  className={cn(
                    'flex size-5 items-center justify-center rounded font-mono font-bold',
                    bases.includes(r!.num) ? 'bg-accent text-accent-foreground' : 'bg-primary text-primary-foreground',
                  )}
                >
                  {r!.num}
                </span>
                <span className="truncate font-medium">{r!.name}</span>
                <span className="ml-auto shrink-0 text-muted-foreground">{r!.jockey}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <footer className="flex shrink-0 flex-col gap-2 border-t border-border bg-card p-2.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">
            Mise de base <span className="font-mono font-semibold text-foreground">{game.basePrice}</span> ×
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
            {price.ok ? (
              <>
                <span className="text-xs text-muted-foreground">
                  {price.combinations} comb. × {game.basePrice} × {coef}
                </span>
                <Money value={stake} currency={operator.currency} className={cn('text-2xl leading-tight', overMax && 'text-destructive')} />
              </>
            ) : (
              <span className="flex items-start gap-1.5 text-sm font-medium leading-snug">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-accent-foreground" aria-hidden />
                {price.hint}
              </span>
            )}
            {overMax && <span className="text-xs font-semibold text-destructive">Mise max {operator.limits.maxStake.toLocaleString('fr-FR')}</span>}
            {cartFull && <span className="text-xs font-semibold text-destructive">Ticket plein</span>}
          </div>
          <PosButton onClick={add} disabled={!price.ok || cartFull || overMax} className="shrink-0 px-4">
            <Plus className="size-5" aria-hidden />
            Ajouter
          </PosButton>
        </div>
      </footer>
    </div>
  )
}

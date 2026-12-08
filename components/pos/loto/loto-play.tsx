'use client'

import { Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import {
  WILDCARD,
  combinationCount,
  drawLabel,
  drawMultiplier,
  drawOptions,
  initialDraw,
  lineSummary,
  maxPicks,
  needsCustomerPhone,
  validatePicks,
  validateStake,
  validateTicketTotal,
  type LotoGame,
  type LotoLine,
  type LotoLottery,
} from '@/lib/loto'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar, Money, PosButton } from '../primitives'
import { Dialog, type Notice, NoticeDialog } from './loto-dialogs'

export type LotoReceipt = {
  reference: string
  lottery: LotoLottery
  lines: LotoLine[]
  total: number
  phone: string
  soldAt: Date
  printed: boolean
}

export function LotoPlay({
  operator,
  scenario,
  availableCredit,
  lottery,
  game,
  cart,
  onCartChange,
  onSold,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  availableCredit: number
  lottery: LotoLottery
  game: LotoGame
  cart: LotoLine[]
  onCartChange: (cart: LotoLine[]) => void
  onSold: (receipt: LotoReceipt) => void
  onBack: () => void
}) {
  const [formulaName, setFormulaName] = useState(game.formulas[0].name)
  const formula = game.formulas.find((f) => f.name === formulaName) ?? game.formulas[0]
  const draws = drawOptions(game)
  const [draw, setDraw] = useState(initialDraw(game))
  const [picks, setPicks] = useState<string[]>([])
  const [stakeText, setStakeText] = useState(String(game.minLineStake))
  const [notice, setNotice] = useState<Notice | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [phone, setPhone] = useState('')
  const [sending, setSending] = useState(false)

  const limit = maxPicks(game.base, formula)
  const wildcards = picks.filter((p) => p === WILDCARD).length
  const stake = Number.parseInt(stakeText, 10)
  const pickError = validatePicks(picks, game.base, formula)
  const combinations = pickError ? 0 : combinationCount(picks, game.base, lottery.balls)
  const multiplier = drawMultiplier(game, draw)
  const linePrice = !pickError && !validateStake(stake, game) ? stake * combinations * multiplier : 0
  const total = cart.reduce((sum, l) => sum + l.price, 0)
  const askPhone = needsCustomerPhone(lottery, total)

  const changeFormula = (name: string) => {
    setFormulaName(name)
    setPicks([])
  }

  const toggle = (n: string) => {
    if (picks.includes(n)) return setPicks(picks.filter((p) => p !== n))
    if (picks.length >= limit) return setNotice({ tone: 'error', title: 'Grille complète', detail: 'Maximum de numéros atteint pour cette formule.' })
    setPicks([...picks, n])
  }

  const addWildcard = () => {
    if (wildcards >= formula.maxX || picks.length >= game.base)
      return setNotice({ tone: 'error', title: 'Champ impossible', detail: `Au plus ${formula.maxX} X par ligne, dans la base.` })
    setPicks([...picks, WILDCARD])
  }

  const addLine = () => {
    const error = pickError ?? validateStake(stake, game) ?? (draws.length > 0 && !draw ? "Vous n'avez pas sélectionné de tirage." : null)
    if (error) return setNotice({ tone: 'error', title: 'Ligne incomplète', detail: error })
    onCartChange([
      ...cart,
      {
        id: crypto.randomUUID(),
        gameId: game.id,
        gameName: game.name,
        formula: formula.name,
        picks,
        draw,
        drawLabel: draws.length > 0 ? drawLabel(draw) : '',
        stake,
        combinations,
        price: linePrice,
      },
    ])
    setPicks([])
  }

  const validate = () => {
    const error = validateTicketTotal(total, lottery)
    if (error) return setNotice({ tone: 'error', title: 'Montant du ticket invalide', detail: error })
    setPhone('')
    setConfirming(true)
  }

  const send = () => {
    if (askPhone && !/^\d{8,12}$/.test(phone.trim()))
      return setNotice({ tone: 'error', title: 'Téléphone requis', detail: 'Entrez le numéro du client (8 à 12 chiffres).' })
    setConfirming(false)
    setSending(true)
    setTimeout(() => {
      setSending(false)
      const receipt: LotoReceipt = {
        reference: `L${Date.now().toString().slice(-10)}`,
        lottery,
        lines: cart,
        total,
        phone: askPhone ? phone.trim() : '',
        soldAt: new Date(),
        printed: scenario !== 'printer-paper',
      }
      if (scenario === 'rejected-balance' || total > availableCredit)
        return setNotice({ tone: 'error', title: 'Ticket refusé', detail: 'Crédit agent insuffisant. Le ticket est conservé.' })
      if (scenario === 'rejected-closed')
        return setNotice({ tone: 'error', title: 'Ticket refusé', detail: 'Les ventes pour ce tirage sont closes. Le ticket est conservé.' })
      if (scenario === 'network-lost')
        return setNotice({
          tone: 'error',
          title: 'Ticket non confirmé',
          detail: 'Le serveur n’a pas répondu. Vérifiez le solde avant d’en enregistrer un autre.',
        })
      onSold(receipt)
    }, 1200)
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <AppBar title={game.name} subtitle={`${lottery.name} · ${lottery.drawTime}`} onBack={onBack} />

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3 *:shrink-0">
        {game.formulas.length > 1 && (
          <Choice label="Formule" value={formula.name} options={game.formulas.map((f) => ({ value: f.name, label: f.name }))} onChange={changeFormula} />
        )}
        {draws.length > 0 && <Choice label="Tirage" value={draw} options={draws} onChange={setDraw} />}

        <section aria-labelledby="loto-picks" className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="loto-picks" className="text-sm font-semibold">
              Numéros
            </h2>
            <span className="text-xs text-muted-foreground">
              {picks.length}/{formula.ext ? `${game.base + formula.minExt}–${limit}` : game.base} · base {game.base}
            </span>
          </div>
          <div className="flex min-h-12 flex-wrap items-center gap-1.5 rounded-lg border-2 border-border bg-card p-2" aria-live="polite">
            {picks.length === 0 ? (
              <span className="px-1 text-sm text-muted-foreground">Touchez les numéros de la grille</span>
            ) : (
              picks.map((p, i) => (
                <span key={`${p}-${i}`} className="flex size-8 items-center justify-center rounded-full bg-ink font-mono text-sm font-bold text-ink-foreground">
                  {p === WILDCARD ? 'X' : p}
                </span>
              ))
            )}
          </div>
          <div className="grid grid-cols-9 gap-1" role="group" aria-label={`Grille 1 à ${lottery.balls}`}>
            {Array.from({ length: lottery.balls }, (_, i) => String(i + 1)).map((n) => {
              const on = picks.includes(n)
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(n)}
                  className={cn(
                    'flex h-9 items-center justify-center rounded-md border font-mono text-sm font-semibold',
                    on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card active:bg-secondary',
                  )}
                >
                  {n}
                </button>
              )
            })}
          </div>
          <div className="flex gap-2">
            {formula.reqX && (
              <PosButton variant="outline" size="md" className="flex-1" onClick={addWildcard}>
                X champ
              </PosButton>
            )}
            <PosButton variant="outline" size="md" className="flex-1" onClick={() => setPicks(picks.slice(0, -1))} disabled={picks.length === 0}>
              Retirer le dernier
            </PosButton>
          </div>
        </section>

        <label className="flex flex-col gap-1.5">
          <span className="flex items-baseline justify-between text-sm font-semibold">
            Mise par combinaison
            <span className="text-xs font-normal text-muted-foreground">
              {game.minLineStake}–{game.maxLineStake}, par {game.stakeStep}
            </span>
          </span>
          <input
            inputMode="numeric"
            value={stakeText}
            onChange={(e) => setStakeText(e.target.value.replace(/\D/g, '').slice(0, 7))}
            className="h-14 rounded-lg border-2 border-border bg-card px-4 font-mono text-xl font-semibold outline-none focus:border-ink"
          />
        </label>

        <div className="flex items-center justify-between gap-2 rounded-lg bg-secondary px-3 py-2 text-sm">
          <span className="text-muted-foreground">
            {combinations} comb. × {Number.isFinite(stake) ? stake : 0}
            {multiplier > 1 ? ` × ${multiplier} tirages` : ''}
          </span>
          <Money value={linePrice} currency={operator.currency} />
        </div>

        <PosButton variant="ink" onClick={addLine}>
          <Plus className="size-5" aria-hidden />
          Ajouter au ticket
        </PosButton>

        <section aria-labelledby="loto-ticket" className="flex flex-col gap-2">
          <h2 id="loto-ticket" className="text-sm font-semibold">
            Ticket · {cart.length} ligne{cart.length > 1 ? 's' : ''}
          </h2>
          {cart.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">Aucune ligne pour l’instant.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-lg border border-border bg-card">
              {cart.map((line) => (
                <li key={line.id} className="flex items-center gap-2 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {line.gameName} · {line.formula}
                      {line.drawLabel ? ` · ${line.drawLabel}` : ''}
                    </p>
                    <p className="truncate font-mono text-sm">{lineSummary(line)}</p>
                    <p className="text-xs text-muted-foreground">
                      {line.combinations} comb. × {line.stake}
                    </p>
                  </div>
                  <Money value={line.price} className="text-sm" />
                  <button
                    type="button"
                    onClick={() => onCartChange(cart.filter((l) => l.id !== line.id))}
                    aria-label={`Supprimer la ligne ${lineSummary(line)}`}
                    className="flex size-10 items-center justify-center rounded-lg text-destructive active:bg-secondary"
                  >
                    <Trash2 className="size-5" aria-hidden />
                  </button>
                </li>
              ))}
              <li className="flex items-center justify-between p-3">
                <span className="text-sm font-semibold">Total</span>
                <Money value={total} currency={operator.currency} className="text-lg" />
              </li>
            </ul>
          )}
        </section>
      </div>

      <div className="flex shrink-0 gap-2 border-t border-border bg-card p-3">
        <PosButton variant="outline" className="flex-1" onClick={onBack}>
          Précédent
        </PosButton>
        <PosButton className="flex-1" onClick={validate} disabled={cart.length === 0 || sending}>
          Valider le ticket
        </PosButton>
      </div>

      {confirming && (
        <Dialog label="Confirmer le ticket">
          <p className="text-lg font-bold">Confirmez-vous l’envoi du ticket ?</p>
          <div className="flex items-center justify-between rounded-lg bg-secondary px-3 py-2">
            <span className="text-sm text-muted-foreground">
              {cart.length} ligne{cart.length > 1 ? 's' : ''} · {lottery.name}
            </span>
            <Money value={total} currency={operator.currency} className="text-lg" />
          </div>
          {askPhone && (
            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold">Téléphone client</span>
              <input
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 12))}
                placeholder="6XXXXXXXX"
                className="h-12 rounded-lg border-2 border-border bg-card px-3 font-mono text-lg outline-none focus:border-ink"
              />
              <span className="text-xs text-muted-foreground">Obligatoire à partir de {lottery.collectPhoneFrom} {operator.currency}.</span>
            </label>
          )}
          <div className="flex gap-2">
            <PosButton variant="outline" size="md" className="flex-1" onClick={() => setConfirming(false)}>
              Non
            </PosButton>
            <PosButton size="md" className="flex-1" onClick={send}>
              Oui
            </PosButton>
          </div>
        </Dialog>
      )}

      {sending && (
        <Dialog label="Envoi du ticket">
          <p className="flex items-center gap-3 text-base font-semibold">
            <Loader2 className="size-6 animate-spin" aria-hidden />
            Envoi au serveur…
          </p>
        </Dialog>
      )}

      {notice && <NoticeDialog notice={notice} onOk={() => setNotice(null)} />}
    </div>
  )
}

function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="pb-2 text-sm font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={cn(
              'h-11 rounded-lg border-2 px-3 text-sm font-semibold',
              o.value === value ? 'border-ink bg-ink text-ink-foreground' : 'border-border bg-card active:bg-secondary',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}


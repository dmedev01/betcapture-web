'use client'

import { Printer, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { FORMULA_LABEL } from '@/lib/pricing'
import type { OperatorConfig } from '@/lib/operators'
import { selectionLabel, type BetLine } from '@/lib/terminal-types'
import { Money, PosButton } from '../primitives'

export function TicketSheet({
  operator,
  cart,
  availableCredit,
  onRemove,
  onClear,
  onClose,
  onValidate,
}: {
  operator: OperatorConfig
  cart: BetLine[]
  availableCredit: number
  onRemove: (id: string) => void
  onClear: () => void
  onClose: () => void
  onValidate: (phone?: string) => void
}) {
  const [phone, setPhone] = useState('')
  const total = cart.reduce((s, l) => s + l.stake, 0)
  const phoneRequired = total >= operator.limits.phoneRequiredAbove
  const phoneOk = !phoneRequired || phone.replace(/\D/g, '').length >= 8
  const overCredit = total > availableCredit

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-end bg-ink/50" role="dialog" aria-modal aria-label="Ticket en cours">
      <button type="button" className="flex-1" aria-label="Fermer" onClick={onClose} />
      <div className="flex max-h-[88%] flex-col rounded-t-2xl bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-2">
          <h2 className="text-lg font-bold">
            Ticket · {cart.length} pari{cart.length > 1 ? 's' : ''}
          </h2>
          <div className="flex items-center">
            {cart.length > 0 && (
              <button type="button" onClick={onClear} className="h-11 rounded-lg px-3 text-sm font-semibold text-destructive active:bg-secondary">
                Vider
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Fermer" className="flex size-11 items-center justify-center rounded-lg active:bg-secondary">
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>

        <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {cart.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">Aucun pari. Ajoutez un pari depuis la grille.</li>}
          {cart.map((l) => (
            <li key={l.id} className="flex items-center gap-2 border-b border-border px-4 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">
                  {l.gameLabel}
                  {l.toutOrdre && ' tous ordres'} <span className="font-normal text-muted-foreground">· {FORMULA_LABEL[l.formula]}</span>
                </p>
                <p className="truncate text-xs text-muted-foreground">{l.raceLabel}</p>
                <p className="font-mono text-sm font-semibold">{selectionLabel(l)}</p>
                <p className="text-xs text-muted-foreground">
                  {l.combinations} comb. × {l.basePrice} × {l.coef}
                </p>
              </div>
              <Money value={l.stake} className="text-base" />
              <button
                type="button"
                onClick={() => onRemove(l.id)}
                aria-label={`Retirer ${l.gameLabel}`}
                className="flex size-11 items-center justify-center rounded-lg text-destructive active:bg-secondary"
              >
                <Trash2 className="size-5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-2 border-t border-border p-3">
          {phoneRequired && (
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Téléphone client (obligatoire au-delà de {operator.limits.phoneRequiredAbove.toLocaleString('fr-FR')})
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="76 00 00 00"
                className="h-12 rounded-lg border-2 border-input bg-card px-3 font-mono text-lg"
              />
            </label>
          )}
          <div className="flex items-end justify-between">
            <span className="text-sm font-semibold">Total à encaisser</span>
            <Money value={total} currency={operator.currency} className="text-3xl leading-none" />
          </div>
          {overCredit && (
            <p className="text-xs font-semibold text-destructive">
              Dépasse votre crédit disponible ({availableCredit.toLocaleString('fr-FR')}). Le serveur refusera.
            </p>
          )}
          <PosButton
            disabled={cart.length === 0 || !phoneOk}
            onClick={() => onValidate(phoneRequired ? phone : undefined)}
            className="w-full text-lg"
          >
            <Printer className="size-5" aria-hidden />
            Valider et imprimer
          </PosButton>
          <p className="text-center text-[11px] text-muted-foreground">Encaissez avant de valider. Le ticket s’imprime après accord du serveur.</p>
        </div>
      </div>
    </div>
  )
}

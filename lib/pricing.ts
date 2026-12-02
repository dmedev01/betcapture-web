import type { Game } from './mock-data'

/**
 * Ported from domain/combinations.ts (Toolkits.combinaison / GridViewAdapter.arrangement).
 * Java int arithmetic wraps; Math.imul and `| 0` reproduce it so prices match the APK and server.
 */
export function combinaison(k: number, n: number): number {
  let r = 1
  for (let i = 0; i < k; i++) r = (Math.imul(r, (n - i) | 0) / (i + 1)) | 0
  return r
}

export function arrangement(k: number, n: number): number {
  let r = 1
  for (let i = 0; i < k; i++) r = Math.imul(r, (n - i) | 0)
  return r
}

export type Formula = 'UNITAIRE' | 'COMBINEE' | 'CHAMP_PARTIEL' | 'CHAMP_TOTAL'

export const FORMULA_LABEL: Record<Formula, string> = {
  UNITAIRE: 'Unitaire',
  COMBINEE: 'Combinée',
  CHAMP_PARTIEL: 'Champ partiel',
  CHAMP_TOTAL: 'Champ total',
}

export function formulasFor(game: Game): Formula[] {
  if (game.k === 1) return ['UNITAIRE']
  return ['UNITAIRE', 'COMBINEE', 'CHAMP_PARTIEL', 'CHAMP_TOTAL']
}

export type Selection = { bases: number[]; associates: number[] }

export type PriceResult =
  | { ok: true; combinations: number }
  | { ok: false; hint: string }

export function priceSelection(
  game: Game,
  formula: Formula,
  sel: Selection,
  toutOrdre: boolean,
  effectiveRunners: number,
): PriceResult {
  const { k } = game
  const b = sel.bases.length
  const a = sel.associates.length
  const orderFactor = game.ordered && toutOrdre ? arrangement(k, k) : 1
  const plural = (n: number) => (n > 1 ? 's' : '')

  if (formula === 'UNITAIRE') {
    if (a < k) return { ok: false, hint: `Choisissez encore ${k - a} ${k - a > 1 ? 'chevaux' : 'cheval'}` }
    if (a > k) return { ok: false, hint: `${k} cheva${k > 1 ? 'ux' : 'l'} exactement en unitaire` }
    return { ok: true, combinations: orderFactor }
  }
  if (formula === 'COMBINEE') {
    if (a <= k) return { ok: false, hint: `Combinée : au moins ${k + 1} chevaux (${a} choisi${plural(a)})` }
    return { ok: true, combinations: combinaison(k, a) * orderFactor }
  }
  if (b < 1) return { ok: false, hint: 'Touchez d’abord le ou les chevaux de base' }
  if (b >= k) return { ok: false, hint: `${k - 1} base${plural(k - 1)} maximum pour ce pari` }
  const need = k - b
  if (formula === 'CHAMP_PARTIEL') {
    if (a < need) return { ok: false, hint: `Ajoutez au moins ${need - a} associé${plural(need - a)}` }
    return { ok: true, combinations: combinaison(need, a) * orderFactor }
  }
  const pool = effectiveRunners - b
  return { ok: true, combinations: combinaison(need, pool) * orderFactor }
}

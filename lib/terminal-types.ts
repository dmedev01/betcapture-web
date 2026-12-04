import type { Formula, Slot } from './pricing'

export type BetLine = {
  id: string
  raceId: string
  raceLabel: string
  gameCode: string
  gameLabel: string
  formula: Formula
  toutOrdre: boolean
  bases: number[]
  associates: number[]
  champTotal: boolean
  /** Combination positions as entered; X marks a champ placeholder. */
  positions: Slot[]
  basePrice: number
  coef: number
  combinations: number
  stake: number
}

export type SoldTicket = {
  number: string
  lines: BetLine[]
  total: number
  soldAt: Date
  phone?: string
  cancelled?: boolean
}

export type Scenario =
  | 'accepted'
  | 'rejected-balance'
  | 'rejected-closed'
  | 'printer-paper'
  | 'network-landed'
  | 'network-lost'

export const SCENARIOS: { id: Scenario; label: string; detail: string }[] = [
  { id: 'accepted', label: 'Accepté', detail: 'Serveur OK, ticket imprimé' },
  { id: 'rejected-balance', label: 'Refusé · solde', detail: 'Crédit agent insuffisant' },
  { id: 'rejected-closed', label: 'Refusé · course fermée', detail: 'Départ donné entre-temps' },
  { id: 'printer-paper', label: 'Imprimante sans papier', detail: 'Pari enregistré, réimpression' },
  { id: 'network-landed', label: 'Réseau coupé · pari reçu', detail: 'Vérification puis impression' },
  { id: 'network-lost', label: 'Réseau coupé · pari perdu', detail: 'Aucun débit, réessayer' },
]

export type DeviceSize = 'compact' | 'standard' | 'large'

export const DEVICE_SIZES: Record<DeviceSize, { label: string; width: number; height: number }> = {
  compact: { label: '320 × 480', width: 320, height: 480 },
  standard: { label: '360 × 640', width: 360, height: 640 },
  large: { label: '400 × 800', width: 400, height: 800 },
}

export function selectionLabel(line: Pick<BetLine, 'formula' | 'positions' | 'associates'>): string {
  if (line.formula === 'UNITAIRE' || line.formula === 'COMBINEE') return line.associates.join(' – ')
  const assoc = line.formula === 'CHAMP_TOTAL' ? 'Tous' : line.associates.join(' – ')
  return `${line.positions.join(' – ')} / ${assoc}`
}

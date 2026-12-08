export type InstantGame = {
  id: string
  name: string
  price: number
  topPrize: number
}

export type InstantSale = {
  reference: string
  game: InstantGame
  soldAt: Date
  printed: boolean
}

/** A ticket the terminal could not close: it blocks new sales until resolved. */
export type InstantSlot =
  | { kind: 'no-return'; game: InstantGame; sentAt: Date }
  | { kind: 'no-print'; sale: InstantSale }

export const INSTANT_GROUP = 'INSTANT'

export const INSTANT_GAMES: InstantGame[] = [
  { id: 'M200', name: 'Millionnaire 200', price: 200, topPrize: 200000 },
  { id: 'M500', name: 'Millionnaire 500', price: 500, topPrize: 1000000 },
  { id: 'M1000', name: 'Millionnaire 1000', price: 1000, topPrize: 5000000 },
  { id: 'M2000', name: 'Super Millionnaire', price: 2000, topPrize: 25000000 },
]

export function instantReference(): string {
  return `M${Date.now().toString().slice(-11)}`
}

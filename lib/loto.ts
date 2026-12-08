/**
 * LOTO 5/90 rules, ported from the reference web port (products/lotto/*):
 * formula validation, combination counts, stake checks, draws and the customer-phone gate.
 */

export const WILDCARD = '*'
export const ALL_DRAWS = 'ALL_DRAWS'

export type LotoFormula = {
  name: string
  /** Extended formula: the agent may pick more numbers than the base. */
  ext: boolean
  minExt: number
  maxExt: number
  /** Formula plays "champ" picks (the * wildcard). */
  reqX: boolean
  maxX: number
}

export type LotoGame = {
  id: number
  name: string
  base: number
  minLineStake: number
  maxLineStake: number
  stakeStep: number
  formulas: LotoFormula[]
  numberOfDraws: number
  playOnAllDraws: boolean
}

export type LotoLottery = {
  id: string
  name: string
  drawTime: string
  balls: number
  minTicketStake: number
  maxTicketStake: number
  collectPhoneFrom: number | null
  games: LotoGame[]
}

export type LotoLine = {
  id: string
  gameId: number
  gameName: string
  formula: string
  picks: string[]
  draw: string
  drawLabel: string
  stake: number
  combinations: number
  price: number
}

const DIRECT: LotoFormula = { name: 'DIRECT', ext: false, minExt: 0, maxExt: 0, reqX: false, maxX: 0 }
const PERM: LotoFormula = { name: 'PERMUTATION', ext: true, minExt: 1, maxExt: 6, reqX: false, maxX: 0 }
const CHAMP = (maxX: number): LotoFormula => ({ name: 'CHAMP', ext: false, minExt: 0, maxExt: 0, reqX: true, maxX })

const game = (
  id: number,
  name: string,
  base: number,
  formulas: LotoFormula[],
  extra: Partial<LotoGame> = {},
): LotoGame => ({
  id,
  name,
  base,
  minLineStake: 100,
  maxLineStake: 50000,
  stakeStep: 50,
  formulas,
  numberOfDraws: 0,
  playOnAllDraws: false,
  ...extra,
})

export const LOTTERIES: LotoLottery[] = [
  {
    id: 'MIDI',
    name: 'Loto Midi',
    drawTime: '13:00',
    balls: 90,
    minTicketStake: 100,
    maxTicketStake: 500000,
    collectPhoneFrom: 50000,
    games: [
      game(1, 'PREMIER SORTI', 1, [DIRECT, PERM]),
      game(2, 'DEUX SÛRS', 2, [DIRECT, PERM, CHAMP(1)]),
      game(3, 'TROIS SÛRS', 3, [DIRECT, PERM, CHAMP(2)]),
      game(4, 'QUATRE SÛRS', 4, [DIRECT, PERM]),
      game(5, 'CINQ SÛRS', 5, [DIRECT, PERM], { minLineStake: 200, stakeStep: 100 }),
    ],
  },
  {
    id: 'SOIR',
    name: 'Loto Soir · Double tirage',
    drawTime: '19:30',
    balls: 90,
    minTicketStake: 100,
    maxTicketStake: 500000,
    collectPhoneFrom: 50000,
    games: [
      game(11, 'DEUX SÛRS', 2, [DIRECT, PERM, CHAMP(1)], { numberOfDraws: 2 }),
      game(12, 'TROIS SÛRS', 3, [DIRECT, PERM], { numberOfDraws: 2 }),
    ],
  },
  {
    id: 'FLASH',
    name: 'Loto Flash',
    drawTime: 'Toutes les 15 min',
    balls: 90,
    minTicketStake: 200,
    maxTicketStake: 100000,
    collectPhoneFrom: null,
    games: [game(21, 'DEUX SÛRS', 2, [DIRECT])],
  },
]

/** C(n, k), with the Java's 32-bit integer arithmetic. */
export function combinaison(k: number, n: number): number {
  let r = 1
  for (let i = 0; i < k; i++) r = (Math.imul(r, (n - i) | 0) / (i + 1)) | 0
  return r
}

export function combinationCount(picks: readonly string[], base: number, totalBall: number): number {
  const x = picks.filter((p) => p === WILDCARD).length
  const length = picks.length
  const k = x > 0 ? x : base
  const n = length - base > 0 ? (x > 0 ? length - base : length) : x > 0 ? totalBall - (base - x) : base
  return combinaison(k, n)
}

export function maxPicks(base: number, formula: LotoFormula): number {
  return formula.ext ? base + formula.maxExt : base
}

export function validatePicks(picks: readonly string[], base: number, formula: LotoFormula): string | null {
  const length = picks.length
  if (length < base) return `Choisissez ${base} numéro${base > 1 ? 's' : ''} de base.`
  if (length > base && !formula.ext) return 'Maximum de numéros atteint pour cette formule.'
  if (formula.ext) {
    if (length < base + formula.minExt)
      return `Cette formule demande au moins ${formula.minExt} numéro${formula.minExt > 1 ? 's' : ''} en plus de la base.`
    if (length - base > formula.maxExt) return 'Maximum de numéros atteint pour cette formule.'
  }
  return null
}

export function validateStake(stake: number, gameRule: LotoGame): string | null {
  if (!Number.isFinite(stake) || stake <= 0) return 'Entrez la mise.'
  if (stake < gameRule.minLineStake) return `La mise minimale est de ${gameRule.minLineStake}.`
  if (stake > gameRule.maxLineStake) return `La mise maximale est de ${gameRule.maxLineStake}.`
  if (stake % gameRule.stakeStep !== 0) return `La mise doit être un multiple de ${gameRule.stakeStep}.`
  return null
}

export function validateTicketTotal(total: number, lottery: LotoLottery): string | null {
  if (total < lottery.minTicketStake) return `Le ticket doit faire au moins ${lottery.minTicketStake}.`
  if (total > lottery.maxTicketStake) return `Le ticket ne peut pas dépasser ${lottery.maxTicketStake}.`
  return null
}

export function drawLabel(value: string): string {
  if (value === ALL_DRAWS) return 'Les deux'
  if (value === '1') return 'First Set'
  if (value === '2') return 'Last Set'
  return value ? `Tirage ${value}` : ''
}

export type DrawOption = { value: string; label: string }

/** Empty when the game has no draw choice to make. */
export function drawOptions(gameRule: LotoGame): DrawOption[] {
  if (gameRule.numberOfDraws <= 1 || gameRule.playOnAllDraws) return []
  const options = Array.from({ length: gameRule.numberOfDraws }, (_, i) => ({
    value: String(i + 1),
    label: drawLabel(String(i + 1)),
  }))
  return [...options, { value: ALL_DRAWS, label: drawLabel(ALL_DRAWS) }]
}

export function initialDraw(gameRule: LotoGame): string {
  if (gameRule.numberOfDraws < 1) return ''
  if (gameRule.numberOfDraws > 1 && gameRule.playOnAllDraws) return '0'
  return '1'
}

/** "Les deux" plays the line once per draw, so it is charged once per draw. */
export function drawMultiplier(gameRule: LotoGame, draw: string): number {
  return draw === ALL_DRAWS ? Math.max(1, gameRule.numberOfDraws) : 1
}

export function needsCustomerPhone(lottery: LotoLottery, total: number): boolean {
  return lottery.collectPhoneFrom !== null && total >= lottery.collectPhoneFrom
}

export function lineSummary(line: Pick<LotoLine, 'picks'>): string {
  return line.picks.map((p) => (p === WILDCARD ? 'X' : p)).join(' · ')
}

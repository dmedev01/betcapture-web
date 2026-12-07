export type ProductCode =
  | 'HORSE'
  | 'LOTO'
  | 'LUCKY'
  | 'SPORTCASH'
  | 'TICKET'
  | 'CAISSE'
  | 'TELLER'
  | 'SETTINGS'

export type OperatorCode = 'MALI' | 'CIV' | 'CMR'

export type OperatorConfig = {
  code: OperatorCode
  name: string
  wordmark: string
  logo: { src: string; width: number; height: number }
  country: string
  currency: string
  brand: string
  brandForeground: string
  products: ProductCode[]
  /** How the home card groups agent sales: per PMU race (PMU-Mali) or per calendar day. */
  salesPeriod: 'race' | 'day'
  limits: {
    minStake: number
    maxStake: number
    maxBetsPerTicket: number
    phoneRequiredAbove: number
    otpPayoutAbove: number
    cancelWindowMinutes: number
  }
}

export const OPERATORS: Record<OperatorCode, OperatorConfig> = {
  MALI: {
    code: 'MALI',
    name: 'PMU-Mali',
    wordmark: 'PMU·MALI',
    logo: { src: '/operators/mali.png', width: 322, height: 322 },
    country: 'Mali',
    currency: 'FCFA',
    brand: '#006b45',
    brandForeground: '#ffffff',
    products: ['HORSE', 'LOTO', 'LUCKY', 'TICKET', 'CAISSE', 'TELLER', 'SETTINGS'],
    salesPeriod: 'race',
    limits: {
      minStake: 200,
      maxStake: 500000,
      maxBetsPerTicket: 5,
      phoneRequiredAbove: 50000,
      otpPayoutAbove: 100000,
      cancelWindowMinutes: 5,
    },
  },
  CIV: {
    code: 'CIV',
    name: 'LONACI',
    wordmark: 'LONACI',
    logo: { src: '/operators/civ.png', width: 818, height: 202 },
    country: "Côte d'Ivoire",
    currency: 'FCFA',
    brand: '#d9600b',
    brandForeground: '#ffffff',
    products: ['HORSE', 'LOTO', 'SPORTCASH', 'TICKET', 'CAISSE', 'TELLER', 'SETTINGS'],
    salesPeriod: 'day',
    limits: {
      minStake: 500,
      maxStake: 1000000,
      maxBetsPerTicket: 8,
      phoneRequiredAbove: 100000,
      otpPayoutAbove: 200000,
      cancelWindowMinutes: 3,
    },
  },
  CMR: {
    code: 'CMR',
    name: 'PMUC',
    wordmark: 'PMUC',
    logo: { src: '/operators/cmr.png', width: 200, height: 98 },
    country: 'Cameroun',
    currency: 'FCFA',
    brand: '#c8076c',
    brandForeground: '#ffffff',
    products: ['HORSE', 'SPORTCASH', 'TICKET', 'CAISSE', 'SETTINGS'],
    salesPeriod: 'day',
    limits: {
      minStake: 250,
      maxStake: 750000,
      maxBetsPerTicket: 6,
      phoneRequiredAbove: 75000,
      otpPayoutAbove: 150000,
      cancelWindowMinutes: 5,
    },
  },
}

/** Same words as the web port's home menu (config/productLabels.ts + menu.ts). */
export function productLabel(product: ProductCode, operator: OperatorCode): string {
  if (product === 'HORSE') return 'PMU'
  if (product === 'LUCKY') return operator === 'MALI' ? 'MILLIONNAIRE' : 'LUCKY'
  if (product === 'TICKET') return 'TICKET GAGNANT'
  if (product === 'CAISSE') return 'CAISSE'
  if (product === 'TELLER') return operator === 'MALI' ? 'VOUCHER' : 'OPERATIONS'
  if (product === 'SETTINGS') return 'PARAMETRES'
  if (product === 'SPORTCASH') return 'SPORTCASH'
  return 'LOTO'
}

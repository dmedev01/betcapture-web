import type { OperatorCode } from './operators'

/**
 * An airtime provider as the server's `PRD` map describes it. A `direct` provider credits a phone
 * number; otherwise the sale returns a printed recharge PIN (voucher).
 * `mask` is `PREFIX-PREFIX#LENGTH`, e.g. `69-655-656#9`.
 */
export type AirtimeProvider = {
  key: string
  name: string
  direct: boolean
  mask: string
  amounts: number[]
}

export type VoucherSale = {
  reference: string
  provider: AirtimeProvider
  amount: number
  phone: string | null
  code: string | null
  serial: string
  soldAt: Date
  printed: boolean
}

/** A sale the terminal could not close: it blocks new sales until resolved. */
export type VoucherSlot =
  | { kind: 'no-return'; provider: AirtimeProvider; amount: number; phone: string | null; sentAt: Date }
  | { kind: 'no-print'; sale: VoucherSale }

const AMOUNTS = [500, 1000, 2000, 5000, 10000]

export const AIRTIME_PROVIDERS: Record<OperatorCode, AirtimeProvider[]> = {
  MALI: [
    { key: '1', name: 'Orange Mali', direct: false, mask: '', amounts: AMOUNTS },
    { key: '2', name: 'Moov Africa Malitel', direct: false, mask: '', amounts: AMOUNTS },
    { key: '3', name: 'Orange Mali · Direct', direct: true, mask: '7-8-9#8', amounts: AMOUNTS },
  ],
  CIV: [
    { key: '1', name: 'Orange CI', direct: false, mask: '', amounts: AMOUNTS },
    { key: '2', name: 'MTN CI', direct: false, mask: '', amounts: AMOUNTS },
    { key: '3', name: 'Orange CI · Direct', direct: true, mask: '07#10', amounts: AMOUNTS },
    { key: '4', name: 'MTN CI · Direct', direct: true, mask: '05#10', amounts: AMOUNTS },
  ],
  CMR: [
    { key: '1', name: 'PMUC', direct: false, mask: '', amounts: AMOUNTS },
    { key: '2', name: 'YOOME', direct: false, mask: '', amounts: AMOUNTS },
    { key: '3', name: 'Orange Cameroun', direct: true, mask: '69-655-656-657-658-659#9', amounts: AMOUNTS },
    { key: '4', name: 'MTN Cameroun', direct: true, mask: '67-650-651-652-653-654-68#9', amounts: AMOUNTS },
  ],
}

export function parseMask(mask: string): { prefixes: string[]; length: number } | null {
  const [prefixPart = '', lengthPart = ''] = mask.split('#')
  const length = Number.parseInt(lengthPart, 10)
  const prefixes = prefixPart.split('-').filter(Boolean)
  if (!Number.isFinite(length) || prefixes.length === 0) return null
  return { prefixes, length }
}

/** Both conditions are required: a listed prefix AND the exact length. A bad mask refuses. */
export function isPhoneValid(phone: string, mask: string): boolean {
  const rule = parseMask(mask)
  if (!rule || phone.length !== rule.length || !/^\d+$/.test(phone)) return false
  return rule.prefixes.some((p) => phone.startsWith(p))
}

export function phoneHint(mask: string): string {
  const rule = parseMask(mask)
  if (!rule) return 'Numéro non accepté pour cet opérateur'
  return `${rule.length} chiffres, commence par ${rule.prefixes.join(', ')}`
}

export function voucherReference(): string {
  return `V${Date.now().toString().slice(-11)}`
}

export function rechargeCode(): string {
  return Array.from({ length: 14 }, () => Math.floor(Math.random() * 10)).join('')
}

export function serialNumber(): string {
  return `SN${Date.now().toString().slice(-9)}`
}

/** Groups a recharge PIN in blocks of 4 so the customer can type it without errors. */
export function formatRechargeCode(code: string): string {
  return code.replace(/(\d{4})(?=\d)/g, '$1 ')
}

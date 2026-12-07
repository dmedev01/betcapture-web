import type { OperatorCode } from './operators'

export type SettingsId = 'agent' | 'changePin' | 'serverConfig' | 'helpers' | 'log' | 'connectPrinter' | 'logout'

/** Operators that ship "Gestion des Agents" (CoreApp.ActivateHelpers in the web port's menu.ts). */
const HELPERS_OPERATORS: OperatorCode[] = ['MALI', 'CIV']

/** Same labels and order as settingsMenu() in the web port (SettingsList.setSettinglist). */
export function settingsMenu(operator: OperatorCode): { id: SettingsId; label: string }[] {
  const entries: { id: SettingsId; label: string }[] = [
    { id: 'agent', label: 'Parametre Agent' },
    { id: 'changePin', label: 'Changer PIN Agent' },
    { id: 'serverConfig', label: 'Configuration Serveur' },
  ]
  if (HELPERS_OPERATORS.includes(operator)) entries.push({ id: 'helpers', label: 'Gestion des Agents' })
  entries.push({ id: 'log', label: 'Log' })
  entries.push({ id: 'connectPrinter', label: "Connecter L'imprimante" })
  entries.push({ id: 'logout', label: 'Deconnexion' })
  return entries
}

/** Fixed technician PIN guarding Configuration Serveur (CoreApp.ACESS_LOG_PIN). */
export const TECHNICIAN_PIN = '9007'

export type AgentProfile = {
  matricule: string
  phone: string
  macAddress: string
  lastName: string
  firstName: string
}

export const INITIAL_AGENT: AgentProfile = {
  matricule: 'ML-0287',
  phone: '76412893',
  macAddress: '',
  lastName: 'Traoré',
  firstName: 'Awa',
}

/** Same normalisation as the web port: upper-case, colon separated pairs. */
export function normaliseMacAddress(raw: string): string {
  const hex = raw.replace(/[^0-9a-f]/gi, '').toUpperCase().slice(0, 12)
  return hex.match(/.{1,2}/g)?.join(':') ?? ''
}

export type ServerConfig = { host: string; port: string; service: string; secure: boolean; socketUrl: string }

/** Products listed under Configuration Serveur, in each operator's declared order (V2 operators.ts). */
export type ServerProduct = 'HORSE' | 'TELLER' | 'LUCKY' | 'LOTO' | 'VOUCHER'

export const SERVER_PRODUCTS: Record<OperatorCode, ServerProduct[]> = {
  MALI: ['HORSE', 'TELLER', 'LUCKY', 'VOUCHER'],
  CIV: ['HORSE'],
  CMR: ['HORSE', 'LUCKY', 'LOTO', 'VOUCHER'],
}

/** Row titles: HORSE reads PMU for every operator, LUCKY is renamed per operator, the rest show their code. */
export function serverProductLabel(product: ServerProduct, operator: OperatorCode): string {
  if (product === 'HORSE') return 'PMU'
  if (product === 'LUCKY') return operator === 'MALI' ? 'MILLIONNAIRE' : 'LUCKY'
  return product
}

export type ServerConfigs = Partial<Record<ServerProduct, ServerConfig>>

export const EMPTY_SERVER: ServerConfig = { host: '', port: '', service: '', secure: false, socketUrl: '' }

export const INITIAL_SERVERS: ServerConfigs = {
  HORSE: { host: '196.200.84.17', port: '8080', service: 'betcapture', secure: false, socketUrl: '' },
}

export function isServerConfigured(config: ServerConfig | undefined): boolean {
  return Boolean(config?.host.trim() && config.port.trim())
}

export type Helper = {
  matricule: string
  name: string
  phone: string
  active: boolean
  salesToday: number
  ticketsToday: number
}

export const INITIAL_HELPERS: Helper[] = [
  { matricule: 'ML-0287-A1', name: 'Moussa Diarra', phone: '66231874', active: true, salesToday: 42600, ticketsToday: 17 },
  { matricule: 'ML-0287-A2', name: 'Fatoumata Keïta', phone: '79055412', active: true, salesToday: 28400, ticketsToday: 11 },
  { matricule: 'ML-0287-A3', name: 'Ibrahim Coulibaly', phone: '65907731', active: false, salesToday: 0, ticketsToday: 0 },
]

export type LogFile = { date: string; label: string; lines: string[] }

export const PAST_LOGS: LogFile[] = [
  {
    date: '2026-12-02',
    label: 'Hier',
    lines: [
      '07:58:12 INFO  Connexion agent ML-0287',
      '07:58:13 INFO  GET /ser_programme 200 (412 ms)',
      '08:14:40 INFO  VENTE PMU R1C2 Tiercé 2-7-9 · 600 FCFA · ticket 4512-0912-3301',
      '09:02:05 INFO  VENTE LOTO 6/49 · 1 000 FCFA · ticket 4512-0912-3388',
      '10:31:57 WARN  Imprimante : papier faible',
      '11:47:20 INFO  PAIEMENT ticket 4512-0911-8823 · 12 400 FCFA',
      '13:05:44 ERROR POST /ser_pari timeout après 15 000 ms',
      '13:05:52 INFO  Vérification ticket en attente : non enregistré, aucun débit',
      '13:06:10 INFO  VENTE PMU R1C4 Quinté+ 1-2-3-4-5 · 200 FCFA · ticket 4512-0912-4120',
      '15:22:31 INFO  ANNULATION ticket 4512-0912-4388 · 1 200 FCFA',
      '18:40:02 INFO  VERSEMENT 150 000 FCFA · reçu V-22841',
      '19:12:48 INFO  Deconnexion',
    ],
  },
  {
    date: '2026-12-01',
    label: 'Lundi 1 déc.',
    lines: [
      '08:03:41 INFO  Connexion agent ML-0287',
      '08:03:42 INFO  GET /ser_programme 200 (388 ms)',
      '09:44:10 INFO  VENTE PMU R1C1 Couplé gagnant 3-8 · 400 FCFA · ticket 4512-0821-0071',
      '12:10:55 WARN  Réseau coupé (4G) · 42 s',
      '16:58:19 INFO  PAIEMENT ticket 4512-0820-6614 · 3 600 FCFA',
      '19:01:07 INFO  Deconnexion',
    ],
  },
]

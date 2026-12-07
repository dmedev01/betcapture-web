export type Game = {
  code: string
  label: string
  short: string
  k: number
  ordered: boolean
  basePrice: number
}

export const GAMES: Record<string, Game> = {
  SG: { code: 'SG', label: 'Simple gagnant', short: 'S. Gagnant', k: 1, ordered: false, basePrice: 500 },
  SP: { code: 'SP', label: 'Simple placé', short: 'S. Placé', k: 1, ordered: false, basePrice: 500 },
  CG: { code: 'CG', label: 'Couplé gagnant', short: 'Couplé', k: 2, ordered: false, basePrice: 500 },
  TRIO: { code: 'TRIO', label: 'Trio', short: 'Trio', k: 3, ordered: false, basePrice: 300 },
  TIERCE: { code: 'TIERCE', label: 'Tiercé', short: 'Tiercé', k: 3, ordered: true, basePrice: 300 },
  QUARTE: { code: 'QUARTE', label: 'Quarté+', short: 'Quarté+', k: 4, ordered: true, basePrice: 200 },
  QUINTE: { code: 'QUINTE', label: 'Quinté+', short: 'Quinté+', k: 5, ordered: true, basePrice: 200 },
}

export type Runner = { num: number; name: string; jockey: string; cote: number; scratched?: boolean }

export type Race = {
  id: string
  reunion: number
  course: number
  name: string
  hippodrome: string
  discipline: string
  distance: number
  depart: string
  closesInMinutes: number
  games: string[]
  runners: Runner[]
}

const TROTTEURS = [
  ['Idao de Tillard', 'C. Thierry'],
  ['Hooker Berry', 'J.-M. Bazire'],
  ['Inmarosa', 'E. Raffin'],
  ['Hohneck', 'M. Abrivard'],
  ['Just Love You', 'F. Nivard'],
  ['Joyau d’Amour', 'P.-Y. Verva'],
  ['Hussard du Landret', 'D. Thomain'],
  ['Ideal du Pommeau', 'A. Abrivard'],
  ['Jushua Tree', 'Y. Lebourgeois'],
  ['Go On Boy', 'R. Derieux'],
  ['Izoard Védaquais', 'B. Rochard'],
  ['Kontiki d’Ostal', 'G. Gelormini'],
  ['Hip Hop Haufor', 'M. Mottier'],
  ['Josh Power', 'L. Abrivard'],
  ['Ampia Mede Sm', 'N. Bazire'],
  ['Inexess Bleu', 'T. Le Beller'],
] as const

const GALOPEURS = [
  ['Sea Silk Road', 'C. Soumillon'],
  ['Al Riffa', 'M. Guyon'],
  ['Mqse de Sévigné', 'M. Barzalona'],
  ['Feed The Flame', 'S. Pasquier'],
  ['Zarakem', 'A. Pouchin'],
  ['Calif', 'T. Piccone'],
  ['Kalpana', 'A. Lemaitre'],
  ['Silver Knott', 'C. Demuro'],
  ['Purely Wild', 'V. Cheminaud'],
  ['Bright Sky', 'G. Benoist'],
  ['Shamakiya', 'Mlle C. Pacaut'],
  ['Atlantic Dream', 'H. Journiac'],
] as const

const COTES = [3.2, 5.4, 7.1, 4.6, 11.0, 18.5, 9.3, 24.0, 6.8, 14.2, 32.0, 8.7, 41.0, 12.5, 21.0, 16.0]

function runners(
  list: readonly (readonly [string, string])[],
  count: number,
  scratched: number[],
  offset: number,
): Runner[] {
  return Array.from({ length: count }, (_, i) => {
    const [name, jockey] = list[(i + offset) % list.length]
    return {
      num: i + 1,
      name,
      jockey,
      cote: COTES[(i + offset) % COTES.length],
      scratched: scratched.includes(i + 1),
    }
  })
}

export const RACES: Race[] = [
  {
    id: 'R1C3',
    reunion: 1,
    course: 3,
    name: 'Prix de Lille',
    hippodrome: 'Vincennes',
    discipline: 'Trot attelé',
    distance: 2100,
    depart: '13:47',
    closesInMinutes: 4,
    games: ['SG', 'SP', 'CG', 'TRIO'],
    runners: runners(TROTTEURS, 12, [5], 3),
  },
  {
    id: 'R1C4',
    reunion: 1,
    course: 4,
    name: 'Prix de Bretagne',
    hippodrome: 'Vincennes',
    discipline: 'Trot attelé',
    distance: 2700,
    depart: '15:15',
    closesInMinutes: 92,
    games: ['QUINTE', 'QUARTE', 'TIERCE', 'TRIO', 'CG', 'SG', 'SP'],
    runners: runners(TROTTEURS, 16, [7, 12], 0),
  },
  {
    id: 'R1C5',
    reunion: 1,
    course: 5,
    name: 'Prix de Bourgogne',
    hippodrome: 'Vincennes',
    discipline: 'Trot monté',
    distance: 2175,
    depart: '15:50',
    closesInMinutes: 127,
    games: ['SG', 'SP', 'CG', 'TRIO', 'TIERCE'],
    runners: runners(TROTTEURS, 14, [], 6),
  },
  {
    id: 'R2C1',
    reunion: 2,
    course: 1,
    name: 'Prix Ridgway',
    hippodrome: 'Chantilly',
    discipline: 'Plat',
    distance: 1600,
    depart: '16:20',
    closesInMinutes: 157,
    games: ['SG', 'SP', 'CG', 'TRIO'],
    runners: runners(GALOPEURS, 10, [3], 0),
  },
  {
    id: 'R2C2',
    reunion: 2,
    course: 2,
    name: 'Prix Chloé',
    hippodrome: 'Chantilly',
    discipline: 'Plat',
    distance: 1800,
    depart: '16:55',
    closesInMinutes: 192,
    games: ['SG', 'SP', 'CG', 'TRIO', 'TIERCE', 'QUARTE'],
    runners: runners(GALOPEURS, 12, [], 4),
  },
]

export const AGENT = {
  id: 'ML-0287',
  name: 'Awa Traoré',
  point: 'Kiosque Marché de Médine',
  city: 'Bamako',
  terminal: 'Sunmi V2s · T-4471',
  creditLimit: 400000,
}

export type DaySummary = {
  sales: number
  ticketsSold: number
  payouts: number
  ticketsPaid: number
  cancellations: number
  remitted: number
}

export const INITIAL_DAY: DaySummary = {
  sales: 186500,
  ticketsSold: 64,
  payouts: 92000,
  ticketsPaid: 11,
  cancellations: 3000,
  remitted: 50000,
}

export type RaceSales = Record<string, { sales: number; tickets: number }>

export const INITIAL_RACE_SALES: RaceSales = {
  R1C3: { sales: 38500, tickets: 14 },
  R1C4: { sales: 96000, tickets: 31 },
  R1C5: { sales: 12400, tickets: 5 },
}

export type WinningLookup =
  | {
      status: 'winner'
      amount: number
      race: string
      bet: string
      soldAt: string
      soldBy: string
    }
  | { status: 'loser'; race: string; bet: string }
  | { status: 'paid'; paidAt: string; paidBy: string; amount: number }
  | { status: 'pending'; race: string; startsAt: string }
  | { status: 'unknown' }

export const DEMO_TICKETS: { number: string; label: string; result: WinningLookup }[] = [
  {
    number: '451288301127',
    label: 'Gagnant 48 500',
    result: {
      status: 'winner',
      amount: 48500,
      race: 'R1C2 Prix de Rennes · Vincennes',
      bet: 'Couplé gagnant · 4 – 11 · ×2',
      soldAt: '30/11 11:52',
      soldBy: 'ML-0287',
    },
  },
  {
    number: '451290044518',
    label: 'Gagnant 312 000 (OTP)',
    result: {
      status: 'winner',
      amount: 312000,
      race: 'R1C1 Prix d’Aix · Vincennes',
      bet: 'Tiercé ordre · 2 – 9 – 6 · ×1',
      soldAt: '30/11 10:14',
      soldBy: 'ML-0287',
    },
  },
  {
    number: '451287712003',
    label: 'Perdant',
    result: { status: 'loser', race: 'R1C2 Prix de Rennes · Vincennes', bet: 'Simple gagnant · 7 · ×4' },
  },
  {
    number: '451281159946',
    label: 'Déjà payé',
    result: { status: 'paid', paidAt: '30/11 12:31', paidBy: 'ML-0412', amount: 15500 },
  },
  {
    number: '451293380071',
    label: 'Course non courue',
    result: { status: 'pending', race: 'R1C4 Prix de Bretagne · Vincennes', startsAt: '15:15' },
  },
]

export function lookupTicket(number: string): WinningLookup {
  return DEMO_TICKETS.find((t) => t.number === number)?.result ?? { status: 'unknown' }
}

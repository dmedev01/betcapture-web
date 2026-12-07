'use client'

import { OperatorLogo } from './operator-logo'
import {
  Clover,
  Dices,
  Landmark,
  Rabbit,
  Settings,
  Smartphone,
  TicketCheck,
  Volleyball,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react'
import { AGENT, RACES, GAMES, type RaceSales } from '@/lib/mock-data'
import { productLabel, type OperatorConfig, type ProductCode } from '@/lib/operators'
import { cn } from '@/lib/utils'
import { Money } from './primitives'

const ICONS: Record<ProductCode, LucideIcon> = {
  HORSE: Rabbit,
  LOTO: Dices,
  LUCKY: Clover,
  SPORTCASH: Volleyball,
  TICKET: TicketCheck,
  CAISSE: Landmark,
  TELLER: Smartphone,
  SETTINGS: Settings,
}

const BUILT: ProductCode[] = ['HORSE', 'TICKET', 'CAISSE', 'SETTINGS']

export function HomeScreen({
  operator,
  agentName,
  agentMatricule,
  availableCredit,
  salesToday,
  ticketCount,
  raceSales,
  onOpen,
}: {
  operator: OperatorConfig
  agentName: string
  agentMatricule: string
  availableCredit: number
  salesToday: number
  ticketCount: number
  raceSales: RaceSales
  onOpen: (product: ProductCode) => void
}) {
  const quinte = RACES.find((r) => r.games.includes('QUINTE'))
  const currentRace = RACES.find((r) => r.closesInMinutes > 0) ?? RACES[0]
  const byRace = operator.salesPeriod === 'race'
  const sales = byRace ? (raceSales[currentRace.id] ?? { sales: 0, tickets: 0 }) : { sales: salesToday, tickets: ticketCount }
  const products = operator.products.filter((p) => p !== 'HORSE')
  const lowCredit = availableCredit < 50000

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
      <section aria-label="Agent" className="flex flex-col gap-3 rounded-xl bg-ink p-4 text-ink-foreground">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{agentName}</p>
            <p className="truncate text-xs text-ink-foreground/70">
              {agentMatricule} · {AGENT.point}
            </p>
          </div>
          <OperatorLogo operator={operator} className="h-11 max-w-36" />
        </div>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs text-ink-foreground/70">Crédit disponible</p>
            <Money
              value={availableCredit}
              currency={operator.currency}
              className={cn('text-[1.75rem] leading-tight', lowCredit && 'text-accent')}
            />
          </div>
          <div className="text-right">
            <p className="text-xs text-ink-foreground/70">
              {byRace ? `Ventes ${currentRace.id} · ${currentRace.depart}` : 'Ventes du jour'}
            </p>
            <Money value={sales.sales} className="text-base" />
            <p className="text-[11px] text-ink-foreground/70">{sales.tickets} tickets</p>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={() => onOpen('HORSE')}
        className="flex min-h-20 items-center gap-3 rounded-xl bg-primary p-4 text-left text-primary-foreground active:brightness-90"
      >
        <Rabbit className="size-8 shrink-0" aria-hidden />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xl font-bold leading-tight">PMU</span>
          {quinte && (
            <span className="truncate text-sm opacity-90">
              {GAMES.QUINTE.label} {quinte.id} · {quinte.name} · {quinte.depart}
            </span>
          )}
        </span>
        <ChevronRight className="size-6 shrink-0" aria-hidden />
      </button>

      <nav aria-label="Produits" className="grid grid-cols-2 gap-2">
        {products.map((p) => {
          const Icon = ICONS[p]
          const built = BUILT.includes(p)
          return (
            <button
              key={p}
              type="button"
              onClick={() => onOpen(p)}
              className={cn(
                'flex min-h-20 flex-col items-start justify-between gap-2 rounded-xl border border-border bg-card p-3 text-left active:bg-secondary',
              )}
            >
  <span className="flex w-full items-start justify-between gap-2">
  <Icon className="size-6 shrink-0" aria-hidden />
  {!built && (
  <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-medium uppercase leading-none text-muted-foreground">
  Bientôt
  </span>
  )}
  </span>
  <span className="w-full min-w-0 break-words text-sm font-bold leading-tight">
  {productLabel(p, operator.code)}
  </span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

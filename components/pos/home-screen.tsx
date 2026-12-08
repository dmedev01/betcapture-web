'use client'

import { OperatorLogo } from './operator-logo'
import {
  Clover,
  Dices,
  Landmark,
  Settings,
  Smartphone,
  TicketCheck,
  Volleyball,
  type LucideIcon,
} from 'lucide-react'
import { IconHorse, type Icon } from '@tabler/icons-react'
import { AGENT, RACES, type RaceSales } from '@/lib/mock-data'
import { productLabel, type OperatorConfig, type ProductCode } from '@/lib/operators'
import { cn } from '@/lib/utils'
import { Money } from './primitives'

const ICONS: Record<ProductCode, LucideIcon | Icon> = {
  HORSE: IconHorse,
  LOTO: Dices,
  LUCKY: Clover,
  SPORTCASH: Volleyball,
  TICKET: TicketCheck,
  CAISSE: Landmark,
  TELLER: Smartphone,
  SETTINGS: Settings,
}

const BUILT: ProductCode[] = ['HORSE', 'LOTO', 'LUCKY', 'TICKET', 'CAISSE', 'TELLER', 'SETTINGS']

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
  const currentRace = RACES.find((r) => r.closesInMinutes > 0) ?? RACES[0]
  const byRace = operator.salesPeriod === 'race'
  const sales = byRace ? (raceSales[currentRace.id] ?? { sales: 0, tickets: 0 }) : { sales: salesToday, tickets: ticketCount }
  const products = operator.products
  const lowCredit = availableCredit < 50000

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
      <section aria-label="Agent" className="flex flex-col gap-3 rounded-xl bg-primary p-4 text-primary-foreground">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{agentName}</p>
            <p className="truncate text-xs text-primary-foreground/80">
              {agentMatricule} · {AGENT.point}
            </p>
          </div>
          <OperatorLogo operator={operator} className="h-11 max-w-36" />
        </div>
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-xs text-primary-foreground/80">Crédit disponible</p>
            <Money
              value={availableCredit}
              currency={operator.currency}
              className={cn('text-[1.75rem] leading-tight', lowCredit && 'text-accent')}
            />
          </div>
          <div className="text-right">
            <p className="text-xs text-primary-foreground/80">
              {byRace ? `Ventes ${currentRace.id} · ${currentRace.depart}` : 'Ventes du jour'}
            </p>
            <Money value={sales.sales} className="text-base" />
            <p className="text-[11px] text-primary-foreground/80">{sales.tickets} tickets</p>
          </div>
        </div>
      </section>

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
                'flex min-h-20 flex-col items-start justify-between gap-2 rounded-xl border border-border bg-card p-3 text-left text-card-foreground active:bg-muted',
              )}
            >
              <span className="flex w-full items-start justify-between gap-2">
                <Icon className="size-6 shrink-0 text-primary" aria-hidden />
                {!built && (
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase leading-none text-muted-foreground">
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

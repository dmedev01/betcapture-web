'use client'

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
import { AGENT, RACES, GAMES } from '@/lib/mock-data'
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
  onOpen,
}: {
  operator: OperatorConfig
  agentName: string
  agentMatricule: string
  availableCredit: number
  salesToday: number
  ticketCount: number
  onOpen: (product: ProductCode) => void
}) {
  const quinte = RACES.find((r) => r.games.includes('QUINTE'))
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
          <span className="shrink-0 rounded-md bg-primary px-2 py-1 text-xs font-bold text-primary-foreground">
            {operator.wordmark}
          </span>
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
            <p className="text-xs text-ink-foreground/70">Ventes du jour</p>
            <Money value={salesToday} className="text-base" />
            <p className="text-[11px] text-ink-foreground/70">{ticketCount} tickets</p>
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
              <Icon className="size-6" aria-hidden />
              <span className="flex w-full items-center justify-between gap-1">
                <span className="text-sm font-bold leading-tight">{productLabel(p, operator.code)}</span>
                {!built && <span className="text-[10px] font-medium uppercase text-muted-foreground">Bientôt</span>}
              </span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

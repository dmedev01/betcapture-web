'use client'

import { useState, type CSSProperties } from 'react'
import { AGENT, INITIAL_DAY, INITIAL_RACE_SALES, type DaySummary, type RaceSales } from '@/lib/mock-data'
import { OPERATORS, productLabel, type OperatorCode, type ProductCode } from '@/lib/operators'
import { DEVICE_SIZES, type BetLine, type DeviceSize, type Scenario, type SoldTicket } from '@/lib/terminal-types'
import { CaisseScreen } from './caisse-screen'
import type { VersementSlot } from './versement-screen'
import { OperationsScreen } from './operations-screen'
import { DemoPanel } from './demo-panel'
import { HomeScreen } from './home-screen'
import { LotoScreen } from './loto/loto-screen'
import { MillionnaireScreen } from './millionnaire/millionnaire-screen'
import type { InstantSale, InstantSlot } from '@/lib/millionnaire'
import type { VoucherSlot } from '@/lib/vouchers'
import { PmuScreen } from './pmu/pmu-screen'
import { TicketSheet } from './pmu/ticket-sheet'
import { AppBar } from './primitives'
import { LoginScreen } from './settings/access-dialogs'
import { SettingsScreen } from './settings/settings-screen'
import { INITIAL_AGENT, INITIAL_HELPERS, INITIAL_SERVERS, type AgentProfile, type Helper, type ServerConfigs } from '@/lib/settings'
import { StatusBar } from './status-bar'
import { TransactionDialog } from './transaction-dialog'

type Screen = 'home' | ProductCode

const INITIAL_CREDIT = 158000

export function TerminalApp() {
  const [operatorCode, setOperatorCode] = useState<OperatorCode>('MALI')
  const operator = OPERATORS[operatorCode]
  const [device, setDevice] = useState<DeviceSize>('standard')
  const [scenario, setScenario] = useState<Scenario>('accepted')
  const [demoOpen, setDemoOpen] = useState(false)

  const [screen, setScreen] = useState<Screen>('home')
  const [cart, setCart] = useState<BetLine[]>([])
  const [sheetOpen, setSheetOpen] = useState(false)
  const [pending, setPending] = useState<{ lines: BetLine[]; phone?: string } | null>(null)
  const [credit, setCredit] = useState(INITIAL_CREDIT)
  const [day, setDay] = useState<DaySummary>(INITIAL_DAY)
  const [raceSales, setRaceSales] = useState<RaceSales>(INITIAL_RACE_SALES)
  const [tickets, setTickets] = useState<SoldTicket[]>([])
  const [printerOk, setPrinterOk] = useState(true)
  const [payoutPrefill, setPayoutPrefill] = useState<string>()
  const [versementSlot, setVersementSlot] = useState<VersementSlot | null>(null)
  const [agent, setAgent] = useState<AgentProfile>(INITIAL_AGENT)
  const [servers, setServers] = useState<ServerConfigs>(INITIAL_SERVERS)
  const [helpers, setHelpers] = useState<Helper[]>(INITIAL_HELPERS)
  const [loggedIn, setLoggedIn] = useState(true)
  const [instantSales, setInstantSales] = useState<InstantSale[]>([])
  const [instantSlot, setInstantSlot] = useState<InstantSlot | null>(null)
  const [voucherSlot, setVoucherSlot] = useState<VoucherSlot | null>(null)

  const online = !pending || !(scenario === 'network-landed' || scenario === 'network-lost')

  const applyRaceSales = (lines: BetLine[], sign: 1 | -1) => {
    setRaceSales((current) => {
      const next = { ...current }
      const races = new Set<string>()
      for (const line of lines) {
        const entry = next[line.raceId] ?? { sales: 0, tickets: 0 }
        next[line.raceId] = { ...entry, sales: entry.sales + sign * line.stake }
        races.add(line.raceId)
      }
      for (const id of races) next[id] = { ...next[id], tickets: next[id].tickets + sign }
      return next
    })
  }

  const commitTicket = (t: SoldTicket) => {
    setCredit((c) => c - t.total)
    setDay((d) => ({ ...d, sales: d.sales + t.total, ticketsSold: d.ticketsSold + 1 }))
    applyRaceSales(t.lines, 1)
    setTickets((ts) => [t, ...ts])
    setCart([])
  }

  const cancelTicket = (number: string) => {
    const t = tickets.find((x) => x.number === number)
    if (!t) return
    setTickets((ts) => ts.map((x) => (x.number === number ? { ...x, cancelled: true } : x)))
    setCredit((c) => c + t.total)
    setDay((d) => ({ ...d, cancellations: d.cancellations + t.total }))
    applyRaceSales(t.lines, -1)
  }

  const openDemoTicket = (n: string) => {
    setPayoutPrefill(`${n}#${Date.now()}`)
    setScreen('CAISSE')
    setDemoOpen(false)
  }

  const size = DEVICE_SIZES[device]
  const brandStyle = {
    '--primary': operator.brand,
    '--primary-foreground': operator.brandForeground,
    '--device-w': `${size.width}px`,
    '--device-h': `${size.height}px`,
  } as CSSProperties

  const demoPanel = (onClose?: () => void) => (
    <DemoPanel
      operator={operatorCode}
      device={device}
      scenario={scenario}
      onOperator={setOperatorCode}
      onDevice={setDevice}
      onScenario={setScenario}
      onDemoTicket={openDemoTicket}
      onClose={onClose}
    />
  )

  return (
    <div className="flex min-h-dvh items-stretch justify-center gap-10 lg:items-center lg:p-6">
      <div
        style={brandStyle}
        className="relative flex h-dvh w-full flex-col overflow-hidden bg-background lg:h-[min(var(--device-h),calc(100dvh-3rem))] lg:w-[var(--device-w)] lg:shrink-0 lg:rounded-[1.75rem] lg:border-[10px] lg:border-ink lg:shadow-2xl"
      >
        <StatusBar wordmark={operator.wordmark} online={online} printerOk={printerOk} onDemo={() => setDemoOpen(true)} />

        {!loggedIn && (
          <LoginScreen
            operator={operator}
            agent={agent}
            onLogin={() => {
              setLoggedIn(true)
              setScreen('home')
            }}
          />
        )}
        {loggedIn && screen === 'SETTINGS' && (
          <SettingsScreen
            operator={operator}
            agent={agent}
            servers={servers}
            helpers={helpers}
            tickets={tickets}
            scenario={scenario}
            printerOk={printerOk}
            cartCount={cart.length}
            onAgentSaved={setAgent}
            onServerSaved={(product, config) => setServers((s) => ({ ...s, [product]: config }))}
            onHelpersChange={setHelpers}
            onPrinterChange={setPrinterOk}
            onLogout={() => {
              setCart([])
              setLoggedIn(false)
            }}
            onBack={() => setScreen('home')}
          />
        )}
        {loggedIn && screen === 'home' && (
          <HomeScreen
            operator={operator}
            agentName={`${agent.firstName} ${agent.lastName}`.trim() || agent.matricule}
            agentMatricule={agent.matricule}
            availableCredit={credit}
            salesToday={day.sales}
            ticketCount={day.ticketsSold}
            raceSales={raceSales}
            onOpen={setScreen}
          />
        )}
        {screen === 'HORSE' && (
          <PmuScreen
            key={operatorCode}
            operator={operator}
            cart={cart}
            onAdd={(l) => setCart((c) => [...c, l])}
            onOpenTicket={() => setSheetOpen(true)}
            onBack={() => setScreen('home')}
          />
        )}
        {loggedIn && screen === 'CAISSE' && (
          <CaisseScreen
            key={payoutPrefill ?? 'caisse'}
            operator={operator}
            day={day}
            availableCredit={credit}
            tickets={tickets}
            raceSales={raceSales}
            scenario={scenario}
            initialView={payoutPrefill ? 'ticket' : 'menu'}
            payoutPrefill={payoutPrefill?.split('#')[0]}
            onPaid={(amount) => {
              setCredit((c) => c + amount)
              setDay((d) => ({ ...d, payouts: d.payouts + amount, ticketsPaid: d.ticketsPaid + 1 }))
            }}
            onRemit={(amount) => {
              setCredit((c) => Math.min(AGENT.creditLimit, c + amount))
              setDay((d) => ({ ...d, remitted: d.remitted + amount }))
            }}
            onCancelTicket={cancelTicket}
            versementSlot={versementSlot}
            onVersementSlotChange={setVersementSlot}
            onBack={() => {
              setPayoutPrefill(undefined)
              setScreen('home')
            }}
          />
        )}
        {loggedIn && screen === 'TELLER' && (
          <OperationsScreen
            key={operatorCode}
            operator={operator}
            scenario={scenario}
            availableCredit={credit}
            voucherSlot={voucherSlot}
            onVoucherSlotChange={setVoucherSlot}
            onVoucherSold={(sale) => {
              setCredit((c) => c - sale.amount)
              setDay((d) => ({ ...d, sales: d.sales + sale.amount }))
            }}
            onPrinterChange={setPrinterOk}
            onBack={() => setScreen('home')}
          />
        )}
        {loggedIn && screen === 'LOTO' && (
          <LotoScreen
            key={operatorCode}
            operator={operator}
            scenario={scenario}
            availableCredit={credit}
            onSold={(total) => {
              setCredit((c) => c - total)
              setDay((d) => ({ ...d, sales: d.sales + total, ticketsSold: d.ticketsSold + 1 }))
            }}
            onPrinterChange={setPrinterOk}
            onBack={() => setScreen('home')}
          />
        )}
        {loggedIn && screen === 'LUCKY' && (
          <MillionnaireScreen
            key={operatorCode}
            operator={operator}
            scenario={scenario}
            availableCredit={credit}
            sales={instantSales}
            slot={instantSlot}
            onSlotChange={setInstantSlot}
            onSold={(sale) => {
              setCredit((c) => c - sale.game.price)
              setDay((d) => ({ ...d, sales: d.sales + sale.game.price, ticketsSold: d.ticketsSold + 1 }))
              setInstantSales((s) => [sale, ...s])
            }}
            onPrinterChange={setPrinterOk}
            onBack={() => setScreen('home')}
          />
        )}
        {loggedIn && !(['home', 'HORSE', 'LOTO', 'LUCKY', 'CAISSE', 'TELLER', 'SETTINGS'] as Screen[]).includes(screen) && (
          <div className="flex min-h-0 flex-1 flex-col">
            <AppBar title={productLabel(screen as Exclude<Screen, 'home'>, operatorCode)} onBack={() => setScreen('home')} />
            <p className="p-6 text-center text-sm leading-relaxed text-muted-foreground">
              Ce module suit le même système (grille, mise, ticket, validation serveur). Il n’est pas encore inclus dans cette maquette.
            </p>
          </div>
        )}

        {sheetOpen && (
          <TicketSheet
            operator={operator}
            cart={cart}
            availableCredit={credit}
            onRemove={(id) => setCart((c) => c.filter((l) => l.id !== id))}
            onClear={() => setCart([])}
            onClose={() => setSheetOpen(false)}
            onValidate={(phone) => {
              setSheetOpen(false)
              setPending({ lines: cart, phone })
            }}
          />
        )}
        {pending && (
          <TransactionDialog
            operator={operator}
            lines={pending.lines}
            phone={pending.phone}
            scenario={scenario}
            availableCredit={credit}
            onCommitted={commitTicket}
            onPrinterChange={setPrinterOk}
            onFinish={() => setPending(null)}
            onBackToTicket={() => {
              setPending(null)
              setSheetOpen(true)
            }}
          />
        )}

        {demoOpen && (
          <div className="absolute inset-0 z-40 overflow-y-auto bg-background p-4 lg:hidden">{demoPanel(() => setDemoOpen(false))}</div>
        )}
      </div>

      <div className="hidden max-h-[calc(100dvh-3rem)] w-80 shrink-0 overflow-y-auto lg:block">{demoPanel()}</div>
    </div>
  )
}

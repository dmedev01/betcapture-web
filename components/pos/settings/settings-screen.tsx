'use client'

import { ChevronRight, FileText, KeyRound, LogOut, Printer, Server, UserCog, Users, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { OperatorConfig } from '@/lib/operators'
import {
  EMPTY_SERVER,
  PAST_LOGS,
  TECHNICIAN_PIN,
  serverProductLabel,
  settingsMenu,
  type AgentProfile,
  type Helper,
  type LogFile,
  type ServerConfig,
  type ServerConfigs,
  type ServerProduct,
  type SettingsId,
} from '@/lib/settings'
import { formatTicketNumber, formatTime } from '@/lib/format'
import type { Scenario, SoldTicket } from '@/lib/terminal-types'
import { cn } from '@/lib/utils'
import { AppBar } from '../primitives'
import { DevicePinDialog, LogoutDialog } from './access-dialogs'
import { AgentSettings } from './agent-settings'
import { ChangePin } from './change-pin'
import { HelpersScreen } from './helpers-screen'
import { LogScreens } from './log-screens'
import { PrinterScreen } from './printer-screen'
import { ServerConfigScreen } from './server-config'
import { ServerProductsScreen } from './server-products'

const ICONS: Record<SettingsId, LucideIcon> = {
  agent: UserCog,
  changePin: KeyRound,
  serverConfig: Server,
  helpers: Users,
  log: FileText,
  connectPrinter: Printer,
  logout: LogOut,
}

type View = 'list' | Exclude<SettingsId, 'logout'>

export function SettingsScreen({
  operator,
  agent,
  servers,
  helpers,
  tickets,
  scenario,
  printerOk,
  cartCount,
  onAgentSaved,
  onServerSaved,
  onHelpersChange,
  onPrinterChange,
  onLogout,
  onBack,
}: {
  operator: OperatorConfig
  agent: AgentProfile
  servers: ServerConfigs
  helpers: Helper[]
  tickets: SoldTicket[]
  scenario: Scenario
  printerOk: boolean
  cartCount: number
  onAgentSaved: (agent: AgentProfile) => void
  onServerSaved: (product: ServerProduct, config: ServerConfig) => void
  onHelpersChange: (helpers: Helper[]) => void
  onPrinterChange: (ok: boolean) => void
  onLogout: () => void
  onBack: () => void
}) {
  const [view, setView] = useState<View>('list')
  const [serverProduct, setServerProduct] = useState<ServerProduct | null>(null)
  const [askPin, setAskPin] = useState(false)
  const [askLogout, setAskLogout] = useState(false)
  const entries = settingsMenu(operator.code)
  const toList = () => setView('list')

  const logs = useMemo<LogFile[]>(() => {
    const today: string[] = [`07:56:03 INFO  Connexion agent ${agent.matricule}`, '07:56:04 INFO  GET /ser_programme 200 (402 ms)']
    for (const t of [...tickets].reverse()) {
      const time = formatTime(t.soldAt)
      today.push(`${time} INFO  VENTE ${t.lines.length} pari(s) · ${t.total} ${operator.currency} · ticket ${formatTicketNumber(t.number)}`)
      if (t.cancelled) today.push(`${time} INFO  ANNULATION ticket ${formatTicketNumber(t.number)}`)
    }
    return [{ date: '2026-12-03', label: 'Aujourd’hui', lines: today }, ...PAST_LOGS]
  }, [tickets, agent.matricule, operator.currency])

  const open = (id: SettingsId) => {
    if (id === 'logout') return setAskLogout(true)
    if (id === 'serverConfig') return setAskPin(true)
    setView(id)
  }

  if (view === 'agent') return <AgentSettings operator={operator} agent={agent} onSaved={onAgentSaved} onBack={toList} />
  if (view === 'changePin') return <ChangePin scenario={scenario} onBack={toList} />
  if (view === 'serverConfig' && serverProduct)
    return (
      <ServerConfigScreen
        key={serverProduct}
        productLabel={serverProductLabel(serverProduct, operator.code)}
        config={servers[serverProduct] ?? EMPTY_SERVER}
        scenario={scenario}
        onSaved={(config) => onServerSaved(serverProduct, config)}
        onBack={() => setServerProduct(null)}
      />
    )
  if (view === 'serverConfig')
    return <ServerProductsScreen operator={operator.code} servers={servers} onSelect={setServerProduct} onBack={toList} />
  if (view === 'helpers')
    return (
      <HelpersScreen
        operator={operator}
        agentMatricule={agent.matricule}
        helpers={helpers}
        onChange={onHelpersChange}
        onBack={toList}
      />
    )
  if (view === 'log') return <LogScreens files={logs} onBack={toList} />
  if (view === 'connectPrinter') return <PrinterScreen printerOk={printerOk} onPrinterChange={onPrinterChange} onBack={toList} />

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="PARAMETRES" subtitle={`${operator.code} · ${agent.matricule}`} onBack={onBack} />
      <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {entries.map((e) => {
          const Icon = ICONS[e.id]
          const danger = e.id === 'logout'
          return (
            <li key={e.id} className="border-b border-border">
              <button
                type="button"
                onClick={() => open(e.id)}
                className="flex min-h-14 w-full items-center gap-3 bg-card px-3 text-left active:bg-secondary"
              >
                <Icon className={cn('size-5 shrink-0', danger ? 'text-destructive' : 'text-muted-foreground')} aria-hidden />
                <span className={cn('flex-1 text-sm font-semibold', danger && 'text-destructive')}>{e.label}</span>
                {e.id === 'connectPrinter' && !printerOk && (
                  <span className="shrink-0 rounded bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-destructive-foreground">
                    Sans papier
                  </span>
                )}
                {!danger && <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
              </button>
            </li>
          )
        })}
      </ul>

      {askPin && (
        <DevicePinDialog
          expected={TECHNICIAN_PIN}
          onDismiss={() => setAskPin(false)}
          onSuccess={() => {
            setAskPin(false)
            setView('serverConfig')
          }}
        />
      )}
      {askLogout && (
        <LogoutDialog
          cartCount={cartCount}
          onDismiss={() => setAskLogout(false)}
          onConfirm={() => {
            setAskLogout(false)
            onLogout()
          }}
        />
      )}
    </div>
  )
}

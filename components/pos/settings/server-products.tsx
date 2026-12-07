'use client'

import { ChevronRight } from 'lucide-react'
import type { OperatorCode } from '@/lib/operators'
import {
  SERVER_PRODUCTS,
  isServerConfigured,
  serverProductLabel,
  type ServerConfigs,
  type ServerProduct,
} from '@/lib/settings'
import { AppBar } from '../primitives'

export function ServerProductsScreen({
  operator,
  servers,
  onSelect,
  onBack,
}: {
  operator: OperatorCode
  servers: ServerConfigs
  onSelect: (product: ServerProduct) => void
  onBack: () => void
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Configuration Serveur" subtitle="Choisissez un produit" onBack={onBack} />
      <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {SERVER_PRODUCTS[operator].map((product) => {
          const config = servers[product]
          const configured = isServerConfigured(config)
          return (
            <li key={product} className="border-b border-border">
              <button
                type="button"
                onClick={() => onSelect(product)}
                className="flex min-h-16 w-full items-center gap-3 bg-card px-3 py-2 text-left active:bg-secondary"
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-bold">{serverProductLabel(product, operator)}</span>
                  <span className="truncate font-mono text-xs text-muted-foreground">
                    {configured && config ? `${config.host}:${config.port}` : 'Non configuré'}
                  </span>
                </span>
                {configured ? (
                  <span className="shrink-0 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                    Configuré
                  </span>
                ) : (
                  <span className="shrink-0 rounded border border-border px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                    À faire
                  </span>
                )}
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

'use client'

import { ChevronRight, TicketPercent, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import type { OperatorConfig } from '@/lib/operators'
import type { Scenario } from '@/lib/terminal-types'
import type { VoucherSale, VoucherSlot } from '@/lib/vouchers'
import { VoucherScreen } from './operations/voucher-screen'
import { AppBar, PosButton } from './primitives'
import { AGENT_PIN, DevicePinDialog } from './settings/access-dialogs'

export function OperationsScreen({
  operator,
  scenario,
  availableCredit,
  voucherSlot,
  onVoucherSlotChange,
  onVoucherSold,
  onPrinterChange,
  onBack,
}: {
  operator: OperatorConfig
  scenario: Scenario
  availableCredit: number
  voucherSlot: VoucherSlot | null
  onVoucherSlotChange: (slot: VoucherSlot | null) => void
  onVoucherSold: (sale: VoucherSale) => void
  onPrinterChange: (ok: boolean) => void
  onBack: () => void
}) {
  const [unlocked, setUnlocked] = useState(false)
  const [open, setOpen] = useState<'voucher' | null>(null)

  if (!unlocked)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <AppBar title="Opérations" onBack={onBack} />
        <DevicePinDialog
          expected={AGENT_PIN}
          label="PIN agent"
          prompt="Entrez votre PIN pour accéder aux opérations."
          errorText="PIN incorrect. Réessayez."
          onSuccess={() => setUnlocked(true)}
          onDismiss={onBack}
        />
      </div>
    )

  if (open === 'voucher')
    return (
      <VoucherScreen
        operator={operator}
        scenario={scenario}
        availableCredit={availableCredit}
        slot={voucherSlot}
        onSlotChange={onVoucherSlotChange}
        onSold={onVoucherSold}
        onPrinterChange={onPrinterChange}
        onBack={() => setOpen(null)}
      />
    )

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Opérations" onBack={onBack} />
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        <li>
          <button
            type="button"
            onClick={() => setOpen('voucher')}
            className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left active:bg-secondary"
          >
            <TicketPercent className="size-6 shrink-0 text-primary" aria-hidden />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-bold">RECHARGE VOUCHER</span>
              <span className="truncate text-xs text-muted-foreground">Crédit téléphone · coupon ou recharge directe</span>
            </span>
            {voucherSlot && (
              <span className="flex items-center gap-1 rounded bg-destructive px-1.5 py-0.5 text-[11px] font-semibold text-destructive-foreground">
                <TriangleAlert className="size-3" aria-hidden />
                À régler
              </span>
            )}
            <ChevronRight className="size-5 shrink-0" aria-hidden />
          </button>
        </li>
      </ul>
      <div className="shrink-0 border-t border-border p-3">
        <PosButton variant="outline" className="w-full" onClick={onBack}>
          Précédent
        </PosButton>
      </div>
    </div>
  )
}

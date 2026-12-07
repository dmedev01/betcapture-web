'use client'

import { useState } from 'react'
import { AppBar, PosButton } from './primitives'
import { AGENT_PIN, DevicePinDialog } from './settings/access-dialogs'

const ITEMS: { id: string; label: string; soon?: boolean }[] = [{ id: 'vouchers', label: 'VOUCHERS', soon: true }]

export function OperationsScreen({ onBack }: { onBack: () => void }) {
  const [unlocked, setUnlocked] = useState(false)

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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Opérations" onBack={onBack} />
      <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {ITEMS.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              disabled={item.soon}
              className="flex min-h-14 w-full items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 text-left text-sm font-bold active:bg-secondary disabled:opacity-60"
            >
              {item.label}
              {item.soon && (
                <span className="rounded bg-secondary px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">BIENTÔT</span>
              )}
            </button>
          </li>
        ))}
      </ul>
      <div className="shrink-0 border-t border-border p-3">
        <PosButton variant="outline" className="w-full" onClick={onBack}>
          Précédent
        </PosButton>
      </div>
    </div>
  )
}

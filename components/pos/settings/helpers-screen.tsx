'use client'

import { Plus, UserRound } from 'lucide-react'
import { useState } from 'react'
import type { OperatorConfig } from '@/lib/operators'
import type { Helper } from '@/lib/settings'
import { cn } from '@/lib/utils'
import { AppBar, Money, PosButton } from '../primitives'
import { Field, FormActions, FormBody, Notice } from './field'

export function HelpersScreen({
  operator,
  agentMatricule,
  helpers,
  onChange,
  onBack,
}: {
  operator: OperatorConfig
  agentMatricule: string
  helpers: Helper[]
  onChange: (helpers: Helper[]) => void
  onBack: () => void
}) {
  const [adding, setAdding] = useState(false)
  const activeCount = helpers.filter((h) => h.active).length
  const totalSales = helpers.reduce((s, h) => s + h.salesToday, 0)

  if (adding) {
    return (
      <AddHelper
        nextMatricule={`${agentMatricule}-A${helpers.length + 1}`}
        onCancel={() => setAdding(false)}
        onAdd={(h) => {
          onChange([...helpers, h])
          setAdding(false)
        }}
      />
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Gestion des Agents" subtitle={`${activeCount} actif(s) sur ${helpers.length}`} onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        <div className="flex items-center justify-between rounded-xl bg-card px-3 py-2.5">
          <span className="text-sm">Ventes des aides aujourd’hui</span>
          <Money value={totalSales} currency={operator.currency} className="text-base" />
        </div>
        <ul className="flex flex-col gap-2">
          {helpers.map((h) => (
            <li key={h.matricule} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
              <span
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-full',
                  h.active ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground',
                )}
              >
                <UserRound className="size-5" aria-hidden />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-bold">{h.name}</span>
                <span className="truncate font-mono text-xs text-muted-foreground">
                  {h.matricule} · {h.phone}
                </span>
                <span className="text-xs text-muted-foreground">
                  {h.active ? `${h.ticketsToday} tickets · ` : 'Suspendu'}
                  {h.active && <Money value={h.salesToday} className="text-xs" />}
                </span>
              </div>
              <label className="flex shrink-0 flex-col items-center gap-0.5 text-[10px] font-semibold uppercase">
                <input
                  type="checkbox"
                  checked={h.active}
                  onChange={(e) =>
                    onChange(helpers.map((x) => (x.matricule === h.matricule ? { ...x, active: e.target.checked } : x)))
                  }
                  className="size-6 accent-[var(--primary)]"
                  aria-label={`${h.name} actif`}
                />
                {h.active ? 'Actif' : 'Inactif'}
              </label>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Un aide suspendu ne peut plus vendre sur ce terminal. Ses tickets déjà vendus restent valables.
        </p>
      </div>
      <div className="shrink-0 border-t border-border bg-card p-3">
        <PosButton className="w-full" onClick={() => setAdding(true)}>
          <Plus className="size-5" aria-hidden />
          Ajouter un agent
        </PosButton>
      </div>
    </div>
  )
}

function AddHelper({
  nextMatricule,
  onAdd,
  onCancel,
}: {
  nextMatricule: string
  onAdd: (h: Helper) => void
  onCancel: () => void
}) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    if (!name.trim()) return setError('Veuillez saisir le nom de l’agent.')
    if (phone.replace(/\D/g, '').length < 8) return setError('Veuillez saisir un numéro de téléphone valide.')
    onAdd({ matricule: nextMatricule, name: name.trim(), phone: phone.replace(/\D/g, ''), active: true, salesToday: 0, ticketsToday: 0 })
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Nouvel agent" subtitle={nextMatricule} onBack={onCancel} />
      <FormBody>
        <Field label="Nom et prénom" value={name} onChange={(e) => setName(e.target.value)} autoCorrect="off" />
        <Field
          label="Téléphone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          inputMode="tel"
          className="font-mono"
          hint="Le PIN de l’agent lui est envoyé par SMS à ce numéro."
        />
        {error && <Notice tone="error">{error}</Notice>}
      </FormBody>
      <FormActions>
        <PosButton variant="outline" onClick={onCancel}>
          Précédent
        </PosButton>
        <PosButton onClick={submit}>Valider</PosButton>
      </FormActions>
    </div>
  )
}

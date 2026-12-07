'use client'

import { Hash, LogOut } from 'lucide-react'
import { useState } from 'react'
import type { OperatorConfig } from '@/lib/operators'
import type { AgentProfile } from '@/lib/settings'
import { OperatorLogo } from '../operator-logo'
import { PosButton } from '../primitives'
import { Field, Notice } from './field'

function Scrim({ label, onDismiss, children }: { label: string; onDismiss: () => void; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/60 p-4" role="presentation" onClick={onDismiss}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-sm flex-col gap-3 rounded-xl bg-card p-4 shadow-xl"
      >
        {children}
      </div>
    </div>
  )
}

/** Simulation only: the real terminal checks the agent PIN with the server. */
export const AGENT_PIN = '1357'

/** PIN gate: ACESS_LOG_PIN in front of Configuration Serveur, agent PIN in front of Caisse and Opérations. */
export function DevicePinDialog({
  expected,
  onSuccess,
  onDismiss,
  label = 'Code technicien',
  prompt = 'Réservé au technicien. Entrez le code d’accès.',
  errorText = 'Code incorrect.',
}: {
  expected: string
  onSuccess: () => void
  onDismiss: () => void
  label?: string
  prompt?: string
  errorText?: string
}) {
  const [pin, setPin] = useState('')
  const [wrong, setWrong] = useState(false)
  const submit = () => {
    if (pin === expected) return onSuccess()
    setWrong(true)
    setPin('')
  }
  return (
    <Scrim label={label} onDismiss={onDismiss}>
      <div className="flex items-center gap-2">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary">
          <Hash className="size-5" aria-hidden />
        </span>
        <p className="text-sm font-semibold leading-snug">{prompt}</p>
      </div>
      <input
        type="password"
        inputMode="numeric"
        autoFocus
        value={pin}
        onChange={(e) => {
          setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
          setWrong(false)
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return
          if (e.key === 'Enter' && pin) submit()
        }}
        aria-label={label}
        placeholder="Entrez votre pin"
        className="h-12 rounded-lg border-2 border-border bg-background px-3 font-mono text-xl tracking-[0.5em] outline-none placeholder:font-sans placeholder:text-base placeholder:tracking-normal focus:border-ink"
      />
      {wrong && <Notice tone="error">{errorText}</Notice>}
      <div className="grid grid-cols-2 gap-2">
        <PosButton variant="outline" size="md" onClick={onDismiss}>
          Annuler
        </PosButton>
        <PosButton size="md" disabled={!pin} onClick={submit}>
          VALIDER
        </PosButton>
      </div>
    </Scrim>
  )
}

export function LogoutDialog({ cartCount, onConfirm, onDismiss }: { cartCount: number; onConfirm: () => void; onDismiss: () => void }) {
  return (
    <Scrim label="Deconnexion" onDismiss={onDismiss}>
      <div className="flex items-center gap-2">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary">
          <LogOut className="size-5" aria-hidden />
        </span>
        <p className="text-base font-bold">Se déconnecter ?</p>
      </div>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {cartCount > 0
          ? `Le ticket en cours (${cartCount} pari${cartCount > 1 ? 's' : ''} non validé${cartCount > 1 ? 's' : ''}) sera supprimé. Aucun montant n’a été débité.`
          : 'Vous devrez saisir votre PIN pour vendre à nouveau.'}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <PosButton variant="outline" size="md" onClick={onDismiss}>
          Annuler
        </PosButton>
        <PosButton variant="danger" size="md" onClick={onConfirm}>
          Deconnexion
        </PosButton>
      </div>
    </Scrim>
  )
}

export function LoginScreen({
  operator,
  agent,
  onLogin,
}: {
  operator: OperatorConfig
  agent: AgentProfile
  onLogin: () => void
}) {
  const [matricule, setMatricule] = useState(agent.matricule)
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)

  const submit = () => {
    if (!matricule.trim()) return setError('Veuillez saisir le matricule.')
    if (pin.length !== 4) return setError('Le PIN comporte 4 chiffres.')
    onLogin()
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-4 overflow-y-auto p-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <OperatorLogo operator={operator} className="h-24 max-w-64 p-2" />
          <p className="text-sm text-muted-foreground">Connexion agent</p>
        </div>
        <Field
          label="Matricule"
          value={matricule}
          onChange={(e) => setMatricule(e.target.value)}
          autoCapitalize="characters"
          className="font-mono uppercase"
        />
        <Field
          label="PIN"
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, '').slice(0, 4))
            setError(null)
          }}
          className="font-mono text-xl tracking-[0.5em]"
        />
        {error && <Notice tone="error">{error}</Notice>}
      </div>
      <div className="shrink-0 border-t border-border bg-card p-3">
        <PosButton className="w-full" onClick={submit}>
          Connexion
        </PosButton>
      </div>
    </div>
  )
}

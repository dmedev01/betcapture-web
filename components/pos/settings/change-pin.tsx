'use client'

import { Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Scenario } from '@/lib/terminal-types'
import { AppBar, PosButton } from '../primitives'
import { Field, FormActions, FormBody, Notice } from './field'

type Status = 'idle' | 'sending' | 'done' | 'failed'

export function ChangePin({ scenario, onBack }: { scenario: Scenario; onBack: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const offline = scenario === 'network-lost' || scenario === 'network-landed'

  useEffect(() => {
    if (status !== 'sending') return
    const id = setTimeout(() => setStatus(offline ? 'failed' : 'done'), 1100)
    return () => clearTimeout(id)
  }, [status, offline])

  const digitsOnly = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setter(e.target.value.replace(/\D/g, '').slice(0, 4))
    setError(null)
    if (status !== 'sending') setStatus('idle')
  }

  const submit = () => {
    if (current.length !== 4) return setError('Saisissez votre PIN actuel (4 chiffres).')
    if (next.length !== 4) return setError('Le nouveau PIN doit comporter 4 chiffres.')
    if (next === current) return setError('Le nouveau PIN doit être différent de l’ancien.')
    if (next !== confirm) return setError('La confirmation ne correspond pas au nouveau PIN.')
    setStatus('sending')
  }

  const pinProps = {
    type: 'password' as const,
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    maxLength: 4,
    className: 'font-mono text-xl tracking-[0.5em]',
    disabled: status === 'sending',
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Changer PIN Agent" onBack={onBack} />
      <FormBody>
        <Field label="PIN actuel" value={current} onChange={digitsOnly(setCurrent)} {...pinProps} />
        <Field label="Nouveau PIN" value={next} onChange={digitsOnly(setNext)} {...pinProps} />
        <Field label="Confirmer le nouveau PIN" value={confirm} onChange={digitsOnly(setConfirm)} {...pinProps} />
        {error && <Notice tone="error">{error}</Notice>}
        {status === 'done' && <Notice tone="success">PIN modifié. Utilisez le nouveau PIN dès la prochaine vente.</Notice>}
        {status === 'failed' && <Notice tone="error">Serveur injoignable. Votre PIN n’a pas été modifié.</Notice>}
      </FormBody>
      <FormActions>
        <PosButton variant="outline" onClick={onBack} disabled={status === 'sending'}>
          Précédent
        </PosButton>
        <PosButton onClick={submit} disabled={status === 'sending' || status === 'done'}>
          {status === 'sending' && <Loader2 className="size-5 animate-spin" aria-hidden />}
          {status === 'sending' ? 'Envoi…' : 'Valider'}
        </PosButton>
      </FormActions>
    </div>
  )
}

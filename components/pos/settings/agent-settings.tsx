'use client'

import { useState } from 'react'
import type { OperatorConfig } from '@/lib/operators'
import { normaliseMacAddress, type AgentProfile } from '@/lib/settings'
import { AppBar, PosButton } from '../primitives'
import { Field, FormActions, FormBody, Notice } from './field'

export function AgentSettings({
  operator,
  agent,
  onSaved,
  onBack,
}: {
  operator: OperatorConfig
  agent: AgentProfile
  onSaved: (agent: AgentProfile) => void
  onBack: () => void
}) {
  const [form, setForm] = useState(agent)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const set = (key: keyof AgentProfile) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setSaved(false)
  }

  const save = () => {
    if (!form.matricule.trim()) return setError('Veuillez saisir le matricule.')
    if (!form.phone.trim()) return setError('Veuillez saisir le numéro de téléphone.')
    const record: AgentProfile = {
      matricule: form.matricule.trim().toUpperCase(),
      phone: form.phone.replace(/\s/g, ''),
      lastName: form.lastName.trim(),
      firstName: form.firstName.trim(),
      macAddress: normaliseMacAddress(form.macAddress),
    }
    setForm(record)
    setError(null)
    setSaved(true)
    onSaved(record)
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Parametre Agent" subtitle={operator.code} onBack={onBack} />
      <FormBody>
        <Field
          label="Matricule"
          value={form.matricule}
          onChange={set('matricule')}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          className="font-mono uppercase"
        />
        <Field
          label="Téléphone"
          value={form.phone}
          onChange={set('phone')}
          inputMode="tel"
          autoCorrect="off"
          spellCheck={false}
          className="font-mono"
          hint="Envoyé avec chaque pari PMU. Vérifiez qu’il s’agit bien du numéro de ce terminal."
        />
        <Field
          label="Adresse MAC"
          value={form.macAddress}
          onChange={set('macAddress')}
          placeholder="00:11:22:33:44:55"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          className="font-mono uppercase"
          hint="Facultatif."
        />
        <Field label="Nom" value={form.lastName} onChange={set('lastName')} autoCorrect="off" />
        <Field label="Prénom" value={form.firstName} onChange={set('firstName')} autoCorrect="off" />
        {error && <Notice tone="error">{error}</Notice>}
        {saved && <Notice tone="success">Paramètres agent enregistrés.</Notice>}
      </FormBody>
      <FormActions>
        <PosButton variant="outline" onClick={onBack}>
          Précédent
        </PosButton>
        <PosButton onClick={save}>Valider</PosButton>
      </FormActions>
    </div>
  )
}

'use client'

import { Loader2, PlugZap } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ServerConfig } from '@/lib/settings'
import type { Scenario } from '@/lib/terminal-types'
import { AppBar, PosButton } from '../primitives'
import { Field, FormActions, FormBody, Notice } from './field'

const IPV4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/
const HOSTNAME = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i

type Test = 'idle' | 'testing' | 'ok' | 'failed'

export function ServerConfigScreen({
  productLabel,
  config,
  scenario,
  onSaved,
  onBack,
}: {
  productLabel: string
  config: ServerConfig
  scenario: Scenario
  onSaved: (config: ServerConfig) => void
  onBack: () => void
}) {
  const [form, setForm] = useState(config)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [test, setTest] = useState<Test>('idle')
  const offline = scenario === 'network-lost' || scenario === 'network-landed'

  useEffect(() => {
    if (test !== 'testing') return
    const id = setTimeout(() => setTest(offline ? 'failed' : 'ok'), 900)
    return () => clearTimeout(id)
  }, [test, offline])

  const update = (patch: Partial<ServerConfig>) => {
    setForm((f) => ({ ...f, ...patch }))
    setSaved(false)
    setError(null)
    setTest('idle')
  }

  const validate = () => {
    const host = form.host.trim()
    if (!IPV4.test(host) && !HOSTNAME.test(host)) return 'Adresse du serveur invalide.'
    const port = Number(form.port)
    if (!Number.isInteger(port) || port < 1 || port > 65535) return 'Port invalide (1 à 65535).'
    return null
  }

  const save = () => {
    const problem = validate()
    if (problem) return setError(problem)
    const record = {
      ...form,
      host: form.host.trim(),
      service: form.service.trim().replace(/^\/+|\/+$/g, ''),
      socketUrl: form.socketUrl.trim(),
    }
    setSaved(true)
    onSaved(record)
  }

  const runTest = () => {
    const problem = validate()
    if (problem) return setError(problem)
    setTest('testing')
  }

  const service = form.service.trim().replace(/^\/+|\/+$/g, '')
  const url = `${form.secure ? 'https' : 'http'}://${form.host.trim() || '…'}:${form.port || '…'}${service ? `/${service}` : ''}`

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Configuration Serveur" subtitle={productLabel} onBack={onBack} />
      <FormBody>
        <Field
          label="Adresse IP"
          value={form.host}
          onChange={(e) => update({ host: e.target.value })}
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="font-mono"
        />
        <Field
          label="Port"
          value={form.port}
          onChange={(e) => update({ port: e.target.value.replace(/\D/g, '').slice(0, 5) })}
          inputMode="numeric"
          className="font-mono"
        />
        <Field
          label="Service"
          value={form.service}
          onChange={(e) => update({ service: e.target.value })}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="font-mono"
        />
        <label className="flex h-12 items-center justify-between rounded-lg border-2 border-border bg-card px-3 text-sm font-semibold">
          HTTPS
          <input
            type="checkbox"
            checked={form.secure}
            onChange={(e) => update({ secure: e.target.checked })}
            className="size-5 accent-[var(--primary)]"
          />
        </label>
        <Field
          label="Socket Url"
          value={form.socketUrl}
          onChange={(e) => update({ socketUrl: e.target.value })}
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="font-mono"
        />
        <p className="rounded-lg bg-secondary px-3 py-2 font-mono text-xs break-all">{url}</p>

        <PosButton variant="outline" size="md" onClick={runTest} disabled={test === 'testing'}>
          {test === 'testing' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <PlugZap className="size-4" aria-hidden />}
          Tester la connexion
        </PosButton>
        {test === 'ok' && <Notice tone="success">Serveur joignable · réponse en 142 ms.</Notice>}
        {test === 'failed' && <Notice tone="error">Serveur injoignable. Vérifiez l’adresse, le port et le réseau.</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
        {saved && <Notice tone="success">Configuration enregistrée.</Notice>}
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

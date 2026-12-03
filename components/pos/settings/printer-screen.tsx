'use client'

import { Loader2, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AppBar, PosButton } from '../primitives'
import { Notice } from './field'

type Job = 'idle' | 'connecting' | 'printing' | 'printed'

export function PrinterScreen({
  printerOk,
  onPrinterChange,
  onBack,
}: {
  printerOk: boolean
  onPrinterChange: (ok: boolean) => void
  onBack: () => void
}) {
  const [job, setJob] = useState<Job>('idle')

  useEffect(() => {
    if (job !== 'connecting' && job !== 'printing') return
    const id = setTimeout(() => {
      if (job === 'connecting') {
        onPrinterChange(true)
        setJob('idle')
      } else {
        setJob('printed')
      }
    }, 1100)
    return () => clearTimeout(id)
  }, [job, onPrinterChange])

  const busy = job === 'connecting' || job === 'printing'

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Connecter L'imprimante" onBack={onBack} />
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-secondary">
            <Printer className="size-6" aria-hidden />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-bold">Imprimante intégrée</span>
            <span className="font-mono text-xs text-muted-foreground">Thermique 58 mm · T-4471</span>
          </div>
          <span
            className={
              printerOk
                ? 'shrink-0 rounded bg-success px-2 py-1 text-xs font-bold text-success-foreground'
                : 'shrink-0 rounded bg-destructive px-2 py-1 text-xs font-bold text-destructive-foreground'
            }
          >
            {printerOk ? 'Connectée' : 'Sans papier'}
          </span>
        </div>

        {!printerOk && (
          <Notice tone="error">Rechargez le rouleau puis touchez « Reconnecter ». Les tickets en attente seront réimprimés.</Notice>
        )}
        {job === 'printed' && <Notice tone="success">Page de test imprimée.</Notice>}
      </div>
      <div className="flex shrink-0 flex-col gap-2 border-t border-border bg-card p-3">
        {!printerOk ? (
          <PosButton disabled={busy} onClick={() => setJob('connecting')}>
            {job === 'connecting' && <Loader2 className="size-5 animate-spin" aria-hidden />}
            {job === 'connecting' ? 'Connexion…' : 'Reconnecter'}
          </PosButton>
        ) : (
          <PosButton variant="outline" disabled={busy} onClick={() => setJob('printing')}>
            {job === 'printing' ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Printer className="size-5" aria-hidden />}
            {job === 'printing' ? 'Impression…' : 'Imprimer une page de test'}
          </PosButton>
        )}
      </div>
    </div>
  )
}

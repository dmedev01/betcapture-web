'use client'

import { CircleAlert, CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { PosButton } from '../primitives'

export type Notice = { tone: 'success' | 'error'; title: string; detail: string }

export function Dialog({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-ink/50 p-4">
      <div role="alertdialog" aria-modal="true" aria-label={label} className="flex w-full max-w-sm flex-col gap-4 rounded-xl bg-card p-4 shadow-xl">
        {children}
      </div>
    </div>
  )
}

export function NoticeDialog({ notice, onOk }: { notice: Notice; onOk: () => void }) {
  const Icon = notice.tone === 'success' ? CircleCheck : CircleAlert
  return (
    <Dialog label={notice.title}>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            notice.tone === 'success' ? 'bg-primary text-primary-foreground' : 'bg-destructive text-destructive-foreground',
          )}
        >
          <Icon className="size-6" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-base font-bold">{notice.title}</p>
          <p className="text-sm leading-relaxed">{notice.detail}</p>
        </div>
      </div>
      <PosButton size="md" onClick={onOk} autoFocus>
        OK
      </PosButton>
    </Dialog>
  )
}

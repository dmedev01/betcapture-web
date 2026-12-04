'use client'

import { ChevronRight, FileText } from 'lucide-react'
import { useState } from 'react'
import type { LogFile } from '@/lib/settings'
import { cn } from '@/lib/utils'
import { AppBar } from '../primitives'

export function LogScreens({ files, onBack }: { files: LogFile[]; onBack: () => void }) {
  const [open, setOpen] = useState<LogFile | null>(null)

  if (open) return <LogDisplay file={open} onBack={() => setOpen(null)} />

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title="Log" subtitle={`${files.length} journaux`} onBack={onBack} />
      <ul className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {files.map((f) => {
          const errors = f.lines.filter((l) => l.includes(' ERROR ')).length
          return (
            <li key={f.date} className="border-b border-border">
              <button
                type="button"
                onClick={() => setOpen(f)}
                className="flex min-h-16 w-full items-center gap-3 bg-card px-3 text-left active:bg-secondary"
              >
                <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-bold">{f.label}</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    log_{f.date}.txt · {f.lines.length} lignes
                  </span>
                </span>
                {errors > 0 && (
                  <span className="shrink-0 rounded bg-destructive px-1.5 py-0.5 text-[10px] font-bold text-destructive-foreground">
                    {errors} erreur{errors > 1 ? 's' : ''}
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

function LogDisplay({ file, onBack }: { file: LogFile; onBack: () => void }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AppBar title={file.label} subtitle={`log_${file.date}.txt`} onBack={onBack} />
      <ol className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-ink py-2 font-mono text-[11px] leading-relaxed text-ink-foreground">
        {file.lines.map((line, i) => {
          const level = line.includes(' ERROR ') ? 'error' : line.includes(' WARN ') ? 'warn' : 'info'
          return (
            <li
              key={i}
              className={cn(
                'px-3 py-0.5 break-words',
                level === 'error' && 'bg-destructive/30',
                level === 'warn' && 'text-accent',
              )}
            >
              {line}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

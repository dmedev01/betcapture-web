import { AGENT } from '@/lib/mock-data'
import { formatAmount, formatTicketNumber } from '@/lib/format'
import type { OperatorConfig } from '@/lib/operators'
import { FORMULA_LABEL } from '@/lib/pricing'
import { selectionLabel, type SoldTicket } from '@/lib/terminal-types'
import { OperatorLogo } from './operator-logo'
import { Barcode } from './primitives'

export function PrintedTicket({ ticket, operator }: { ticket: SoldTicket; operator: OperatorConfig }) {
  const date = ticket.soldAt.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  return (
    <article
      aria-label={`Ticket ${formatTicketNumber(ticket.number)}`}
      className="mx-auto flex w-full max-w-64 flex-col gap-2 bg-paper px-4 py-3 font-mono text-[11px] leading-snug text-ink shadow-md"
    >
      <header className="flex flex-col items-center border-b border-dashed border-ink/40 pb-2">
        <OperatorLogo operator={operator} printed className="mb-1 h-10" />
        <span>
          {AGENT.point} · {AGENT.id}
        </span>
        <span>{date}</span>
      </header>
      {ticket.lines.map((l) => (
        <div key={l.id} className="flex flex-col border-b border-dashed border-ink/40 pb-1.5">
          <span className="font-bold">
            {l.raceLabel}
          </span>
          <span>
            {l.gameLabel}
            {l.toutOrdre ? ' TO' : ''} · {FORMULA_LABEL[l.formula]}
          </span>
          <span className="text-sm font-bold">{selectionLabel(l)}</span>
          <span className="flex justify-between">
            <span>
              {l.combinations}c × {l.basePrice} × {l.coef}
            </span>
            <span className="font-bold">{formatAmount(l.stake)}</span>
          </span>
        </div>
      ))}
      <div className="flex justify-between text-sm font-bold">
        <span>TOTAL</span>
        <span>
          {formatAmount(ticket.total)} {operator.currency}
        </span>
      </div>
      <Barcode value={ticket.number} />
      <span className="text-center text-xs font-bold tracking-widest">{formatTicketNumber(ticket.number)}</span>
    </article>
  )
}

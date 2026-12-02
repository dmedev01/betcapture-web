const amountFormatter = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

export function formatAmount(value: number): string {
  return amountFormatter.format(value)
}

export function formatMoney(value: number, currency: string): string {
  return `${amountFormatter.format(value)} ${currency}`
}

export function formatTicketNumber(digits: string): string {
  return digits.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1-')
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

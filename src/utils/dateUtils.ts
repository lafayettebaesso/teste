export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toIso(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function today(): string {
  return toIso(new Date())
}

export function formatDateBR(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  result.setMonth(result.getMonth() + months)
  return result
}

// Returns the last closing date on or before `from`
export function getLastClosingDate(from: Date, closingDay: number): Date {
  const result = new Date(from.getFullYear(), from.getMonth(), closingDay)
  if (result > from) {
    result.setMonth(result.getMonth() - 1)
  }
  return result
}

// Returns the next closing date strictly after `from`
export function getNextClosingDate(from: Date, closingDay: number): Date {
  const last = getLastClosingDate(from, closingDay)
  const next = new Date(last)
  next.setMonth(next.getMonth() + 1)
  return next
}

// Returns the closing date N months from the first closing after `purchaseDate`
export function getInstallmentDueDate(purchaseDate: Date, closingDay: number, installmentIndex: number): Date {
  // first closing on or after purchaseDate
  const candidate = new Date(purchaseDate.getFullYear(), purchaseDate.getMonth(), closingDay)
  if (candidate < purchaseDate) {
    candidate.setMonth(candidate.getMonth() + 1)
  }
  candidate.setMonth(candidate.getMonth() + installmentIndex)
  return candidate
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
}

export function isSameOrBefore(a: Date, b: Date): boolean {
  return a <= b
}

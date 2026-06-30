import { Account, InvoiceState, Transaction, InstallmentGroup } from '../types'
import { parseDate, getLastClosingDate, getNextClosingDate } from './dateUtils'

const TODAY = new Date(2026, 5, 30) // June 30, 2026 (month is 0-indexed)

export function getToday(): Date {
  return TODAY
}

export function getInvoiceState(txDate: Date, card: Account): InvoiceState {
  if (card.type !== 'credit_card' || !card.closingDay) return 'older'
  const lastClosing = getLastClosingDate(TODAY, card.closingDay)
  const prevClosing = getLastClosingDate(new Date(lastClosing.getTime() - 86400000), card.closingDay)
  const nextClosing = getNextClosingDate(TODAY, card.closingDay)

  if (txDate > nextClosing) return 'a_vencer'
  if (txDate > lastClosing) return 'fatura_aberta'
  if (txDate > prevClosing) return 'fatura_fechada'
  return 'older'
}

export function getCreditCardSummary(card: Account, transactions: Transaction[]) {
  if (card.type !== 'credit_card' || !card.closingDay || !card.dueDay) return null

  const lastClosing = getLastClosingDate(TODAY, card.closingDay)
  const nextClosing = getNextClosingDate(TODAY, card.closingDay)

  // Due date for the closed invoice: dueDay of the month after lastClosing
  const dueDate = new Date(lastClosing.getFullYear(), lastClosing.getMonth(), card.dueDay)
  if (dueDate <= lastClosing) dueDate.setMonth(dueDate.getMonth() + 1)

  let faturaFechada = 0
  let faturaAberta = 0
  let aVencer = 0

  for (const tx of transactions) {
    const txDate = parseDate(tx.date)
    const posting = tx.postings.find(p => p.accountId === card.id)
    if (!posting) continue
    // Credit to credit card = negative posting = increasing debt
    const debt = -posting.amount

    const state = getInvoiceState(txDate, card)
    if (state === 'fatura_fechada') faturaFechada += debt
    else if (state === 'fatura_aberta') faturaAberta += debt
    else if (state === 'a_vencer') aVencer += debt
  }

  const used = faturaFechada + faturaAberta + aVencer
  const available = (card.limit ?? 0) - used

  return {
    limit: card.limit ?? 0,
    available,
    used,
    faturaFechada,
    faturaAberta,
    aVencer,
    lastClosingDate: lastClosing,
    nextClosingDate: nextClosing,
    dueDate,
  }
}

export function getInstallmentGroups(card: Account, transactions: Transaction[]): InstallmentGroup[] {
  const groups = new Map<string, Transaction[]>()

  for (const tx of transactions) {
    if (!tx.installmentGroupId) continue
    if (!tx.postings.some(p => p.accountId === card.id)) continue
    const arr = groups.get(tx.installmentGroupId) ?? []
    arr.push(tx)
    groups.set(tx.installmentGroupId, arr)
  }

  return Array.from(groups.entries()).map(([groupId, txs]) => {
    txs.sort((a, b) => a.date.localeCompare(b.date))
    const pending: Transaction[] = []
    const closed: Transaction[] = []
    const open: Transaction[] = []
    const older: Transaction[] = []

    for (const tx of txs) {
      const state = getInvoiceState(parseDate(tx.date), card)
      if (state === 'a_vencer') pending.push(tx)
      else if (state === 'fatura_fechada') closed.push(tx)
      else if (state === 'fatura_aberta') open.push(tx)
      else older.push(tx)
    }

    const posting = txs[0].postings.find(p => p.accountId === card.id)
    const amountPerInstallment = posting ? Math.abs(posting.amount) : 0

    return {
      groupId,
      description: txs[0].description.replace(/ \(\d+\/\d+\)/, ''),
      totalInstallments: txs,
      pending,
      closed,
      open,
      older,
      amountPerInstallment,
    }
  })
}

export function getMonthlyFutureCommitments(card: Account, transactions: Transaction[]): { month: string; amount: number; date: Date }[] {
  const result: { month: string; amount: number; date: Date }[] = []

  for (let i = 0; i < 6; i++) {
    const d = new Date(TODAY.getFullYear(), TODAY.getMonth() + i + 1, card.closingDay ?? 1)
    result.push({ month: d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), amount: 0, date: d })
  }

  for (const tx of transactions) {
    const txDate = parseDate(tx.date)
    const state = getInvoiceState(txDate, card)
    if (state !== 'a_vencer') continue
    const posting = tx.postings.find(p => p.accountId === card.id)
    if (!posting) continue
    const debt = -posting.amount

    for (const bucket of result) {
      if (txDate.getFullYear() === bucket.date.getFullYear() && txDate.getMonth() === bucket.date.getMonth()) {
        bucket.amount += debt
        break
      }
    }
  }

  return result.filter(b => b.amount > 0)
}

import { Transaction, Account } from '../types'
import { parseDate } from './dateUtils'

export function getAccountBalance(accountId: string, transactions: Transaction[], upToDate?: string): number {
  return transactions
    .filter(tx => !upToDate || tx.date <= upToDate)
    .flatMap(tx => tx.postings)
    .filter(p => p.accountId === accountId)
    .reduce((sum, p) => sum + p.amount, 0)
}

export function getAccountTransactions(accountId: string, transactions: Transaction[]): Transaction[] {
  return transactions
    .filter(tx => tx.postings.some(p => p.accountId === accountId))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

export function getCounterAccounts(tx: Transaction, homeAccountId: string, accounts: Account[]): Account[] {
  return tx.postings
    .filter(p => p.accountId !== homeAccountId)
    .map(p => accounts.find(a => a.id === p.accountId))
    .filter((a): a is Account => a !== null && a !== undefined)
}

export function getPostingForAccount(tx: Transaction, accountId: string): number {
  return tx.postings
    .filter(p => p.accountId === accountId)
    .reduce((sum, p) => sum + p.amount, 0)
}

// Returns a description → {counterAccountId, amount} map for autocomplete
export function buildDescriptionMemory(transactions: Transaction[], homeAccountId: string): Map<string, { counterAccountId: string; amount: number }> {
  const map = new Map<string, { counterAccountId: string; amount: number; date: string }>()
  for (const tx of transactions.sort((a, b) => a.date.localeCompare(b.date))) {
    const home = tx.postings.find(p => p.accountId === homeAccountId)
    if (!home) continue
    const counter = tx.postings.find(p => p.accountId !== homeAccountId)
    if (!counter) continue
    map.set(tx.description.toLowerCase(), {
      counterAccountId: counter.accountId,
      amount: Math.abs(home.amount),
      date: tx.date,
    })
  }
  // Strip date from return value
  const result = new Map<string, { counterAccountId: string; amount: number }>()
  map.forEach((v, k) => result.set(k, { counterAccountId: v.counterAccountId, amount: v.amount }))
  return result
}

export function genId(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

export function validateTransaction(postings: { accountId: string; amount: number }[]): boolean {
  if (postings.length < 2) return false
  const sum = postings.reduce((s, p) => s + p.amount, 0)
  return Math.abs(sum) < 0.001
}

export function formatCurrency(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function formatCurrencyCompact(amount: number): string {
  return amount.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

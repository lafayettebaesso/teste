import { create } from 'zustand'
import { Account, Transaction, ViewState } from '../types'
import { INITIAL_ACCOUNTS, INITIAL_TRANSACTIONS } from '../data/mockData'
import { genId } from '../utils/transactionUtils'

interface AccountingStore {
  accounts: Account[]
  transactions: Transaction[]
  view: ViewState
  setView: (v: ViewState) => void
  addTransaction: (tx: Omit<Transaction, 'id'>) => void
  updateTransaction: (id: string, patch: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void
  addAccount: (account: Omit<Account, 'id'>) => void
  updateAccount: (id: string, patch: Partial<Account>) => void
}

export const useAccountingStore = create<AccountingStore>((set) => ({
  accounts: INITIAL_ACCOUNTS,
  transactions: INITIAL_TRANSACTIONS,
  view: { type: 'register' },

  setView: (view) => set({ view }),

  addTransaction: (tx) =>
    set((s) => ({
      transactions: [...s.transactions, { ...tx, id: genId() }].sort((a, b) => a.date.localeCompare(b.date)),
    })),

  updateTransaction: (id, patch) =>
    set((s) => ({
      transactions: s.transactions.map((tx) => (tx.id === id ? { ...tx, ...patch } : tx)),
    })),

  deleteTransaction: (id) =>
    set((s) => ({ transactions: s.transactions.filter((tx) => tx.id !== id) })),

  addAccount: (account) =>
    set((s) => ({
      accounts: [...s.accounts, { ...account, id: genId() }],
    })),

  updateAccount: (id, patch) =>
    set((s) => ({
      accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    })),
}))

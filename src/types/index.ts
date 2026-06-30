export type AccountType = 'checking' | 'credit_card' | 'expense' | 'income'

export interface Account {
  id: string
  name: string        // full path, e.g. "Despesas:Alimentação"
  displayName: string // short label
  type: AccountType
  // credit card only
  limit?: number
  closingDay?: number
  dueDay?: number
}

// positive = debit (increases assets/expenses), negative = credit
// sum of all postings in a transaction must equal 0
export interface Posting {
  accountId: string
  amount: number
}

export interface Transaction {
  id: string
  date: string // YYYY-MM-DD
  description: string
  postings: Posting[]
  installmentGroupId?: string
  installmentNumber?: number
  installmentTotal?: number
}

export type InvoiceState = 'a_vencer' | 'fatura_aberta' | 'fatura_fechada' | 'older'

export interface InstallmentGroup {
  groupId: string
  description: string
  totalInstallments: Transaction[]
  pending: Transaction[]
  closed: Transaction[]
  open: Transaction[]
  older: Transaction[]
  amountPerInstallment: number
}

export type ViewState =
  | { type: 'register' }
  | { type: 'checking'; accountId: string }
  | { type: 'credit-card'; accountId: string }
  | { type: 'account-config'; editId?: string }

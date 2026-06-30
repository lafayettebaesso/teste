import { Account, Transaction } from '../types'
import { getInstallmentDueDate, toIso } from '../utils/dateUtils'

// ─── Accounts ────────────────────────────────────────────────────────────────
export const INITIAL_ACCOUNTS: Account[] = [
  { id: 'checking-1', name: 'Ativos:Banco:Itaú', displayName: 'Banco Itaú', type: 'checking' },
  {
    id: 'cc-1',
    name: 'Passivos:Cartão:Itaucard',
    displayName: 'Itaucard Visa',
    type: 'credit_card',
    limit: 5000,
    closingDay: 10,
    dueDay: 17,
  },
  { id: 'exp-food', name: 'Despesas:Alimentação', displayName: 'Despesas:Alimentação', type: 'expense' },
  { id: 'exp-transport', name: 'Despesas:Transporte', displayName: 'Despesas:Transporte', type: 'expense' },
  { id: 'exp-utilities', name: 'Despesas:Utilidades', displayName: 'Despesas:Utilidades', type: 'expense' },
  { id: 'exp-housing', name: 'Despesas:Moradia', displayName: 'Despesas:Moradia', type: 'expense' },
  { id: 'exp-health', name: 'Despesas:Saúde', displayName: 'Despesas:Saúde', type: 'expense' },
  { id: 'exp-leisure', name: 'Despesas:Lazer', displayName: 'Despesas:Lazer', type: 'expense' },
  { id: 'exp-appliances', name: 'Despesas:Eletrodomésticos', displayName: 'Despesas:Eletrodomésticos', type: 'expense' },
  { id: 'exp-phone', name: 'Despesas:Telefone', displayName: 'Despesas:Telefone', type: 'expense' },
  { id: 'inc-salary', name: 'Receitas:Salário', displayName: 'Receitas:Salário', type: 'income' },
]

// ─── Helper ───────────────────────────────────────────────────────────────────
let _id = 1
function id(): string { return `tx-${String(_id++).padStart(4, '0')}` }

function tx(date: string, description: string, postings: { accountId: string; amount: number }[], extra?: Partial<Transaction>): Transaction {
  return { id: id(), date, description, postings, ...extra }
}

// ─── Build installments ───────────────────────────────────────────────────────
function buildInstallments(
  purchaseDate: string,
  groupId: string,
  baseDesc: string,
  expenseAccountId: string,
  cardAccountId: string,
  totalAmount: number,
  count: number,
  closingDay: number,
): Transaction[] {
  const purchase = new Date(purchaseDate.replace(/-/g, '/'))
  const perInstallment = Math.round((totalAmount / count) * 100) / 100
  return Array.from({ length: count }, (_, i) => {
    const dueDate = getInstallmentDueDate(purchase, closingDay, i)
    return tx(
      toIso(dueDate),
      `${baseDesc} (${i + 1}/${count})`,
      [
        { accountId: expenseAccountId, amount: perInstallment },
        { accountId: cardAccountId, amount: -perInstallment },
      ],
      {
        installmentGroupId: groupId,
        installmentNumber: i + 1,
        installmentTotal: count,
      },
    )
  })
}

// ─── Transactions ─────────────────────────────────────────────────────────────
// Convention: amount positive = debit (increases asset/expense), negative = credit
// Sum of all postings in a transaction = 0

const geladeiraTxs = buildInstallments(
  '2026-03-05',
  'grp-geladeira',
  'Geladeira Electrolux – Magazine Luiza',
  'exp-appliances',
  'cc-1',
  2400,
  12,
  10,
)

const celularTxs = buildInstallments(
  '2026-04-15',
  'grp-celular',
  'iPhone 14 – iPlace',
  'exp-phone',
  'cc-1',
  1500,
  3,
  10,
)

export const INITIAL_TRANSACTIONS: Transaction[] = [
  // ── January 2026 – Checking ────────────────────────────────────────────────
  tx('2026-01-05', 'Salário Janeiro', [{ accountId: 'checking-1', amount: 6000 }, { accountId: 'inc-salary', amount: -6000 }]),
  tx('2026-01-08', 'Supermercado Pão de Açúcar', [{ accountId: 'exp-food', amount: 450 }, { accountId: 'checking-1', amount: -450 }]),
  tx('2026-01-10', 'Aluguel Janeiro', [{ accountId: 'exp-housing', amount: 2000 }, { accountId: 'checking-1', amount: -2000 }]),
  tx('2026-01-15', 'Conta de Luz – Enel', [{ accountId: 'exp-utilities', amount: 180 }, { accountId: 'checking-1', amount: -180 }]),
  tx('2026-01-15', 'Internet – Claro', [{ accountId: 'exp-utilities', amount: 120 }, { accountId: 'checking-1', amount: -120 }]),
  tx('2026-01-22', 'Posto Shell – Combustível', [{ accountId: 'exp-transport', amount: 220 }, { accountId: 'checking-1', amount: -220 }]),

  // ── February 2026 ──────────────────────────────────────────────────────────
  tx('2026-02-05', 'Salário Fevereiro', [{ accountId: 'checking-1', amount: 6000 }, { accountId: 'inc-salary', amount: -6000 }]),
  tx('2026-02-10', 'Aluguel Fevereiro', [{ accountId: 'exp-housing', amount: 2000 }, { accountId: 'checking-1', amount: -2000 }]),
  tx('2026-02-18', 'Supermercado Carrefour', [{ accountId: 'exp-food', amount: 380 }, { accountId: 'checking-1', amount: -380 }]),
  tx('2026-02-25', 'Uber – corrida aeroporto', [{ accountId: 'exp-transport', amount: 85 }, { accountId: 'checking-1', amount: -85 }]),

  // ── March 2026 ─────────────────────────────────────────────────────────────
  tx('2026-03-05', 'Salário Março', [{ accountId: 'checking-1', amount: 6000 }, { accountId: 'inc-salary', amount: -6000 }]),
  tx('2026-03-10', 'Aluguel Março', [{ accountId: 'exp-housing', amount: 2000 }, { accountId: 'checking-1', amount: -2000 }]),
  tx('2026-03-17', 'Pagamento Fatura Itaucard – Fev', [{ accountId: 'cc-1', amount: 200 }, { accountId: 'checking-1', amount: -200 }]),

  // ── April 2026 ─────────────────────────────────────────────────────────────
  tx('2026-04-05', 'Salário Abril', [{ accountId: 'checking-1', amount: 6000 }, { accountId: 'inc-salary', amount: -6000 }]),
  tx('2026-04-10', 'Aluguel Abril', [{ accountId: 'exp-housing', amount: 2000 }, { accountId: 'checking-1', amount: -2000 }]),
  tx('2026-04-15', 'Restaurante Outback', [{ accountId: 'exp-food', amount: 150 }, { accountId: 'cc-1', amount: -150 }]),
  tx('2026-04-17', 'Pagamento Fatura Itaucard – Mar', [{ accountId: 'cc-1', amount: 200 }, { accountId: 'checking-1', amount: -200 }]),
  tx('2026-04-25', 'Uber – trabalho', [{ accountId: 'exp-transport', amount: 45 }, { accountId: 'cc-1', amount: -45 }]),

  // ── May 2026 ───────────────────────────────────────────────────────────────
  tx('2026-05-05', 'Salário Maio', [{ accountId: 'checking-1', amount: 6000 }, { accountId: 'inc-salary', amount: -6000 }]),
  tx('2026-05-10', 'Aluguel Maio', [{ accountId: 'exp-housing', amount: 2000 }, { accountId: 'checking-1', amount: -2000 }]),
  tx('2026-05-15', 'Farmácia Droga Raia', [{ accountId: 'exp-health', amount: 85 }, { accountId: 'cc-1', amount: -85 }]),
  tx('2026-05-17', 'Pagamento Fatura Itaucard – Abr', [{ accountId: 'cc-1', amount: 395 }, { accountId: 'checking-1', amount: -395 }]),
  tx('2026-05-20', 'Supermercado Extra (cartão)', [{ accountId: 'exp-food', amount: 320 }, { accountId: 'cc-1', amount: -320 }]),
  tx('2026-05-28', 'Spotify Premium', [{ accountId: 'exp-leisure', amount: 21.90 }, { accountId: 'cc-1', amount: -21.90 }]),

  // ── June 2026 ──────────────────────────────────────────────────────────────
  tx('2026-06-05', 'Salário Junho', [{ accountId: 'checking-1', amount: 6000 }, { accountId: 'inc-salary', amount: -6000 }]),
  tx('2026-06-10', 'Aluguel Junho', [{ accountId: 'exp-housing', amount: 2000 }, { accountId: 'checking-1', amount: -2000 }]),
  tx('2026-06-15', 'Almoço – Coco Bambu', [{ accountId: 'exp-food', amount: 45 }, { accountId: 'cc-1', amount: -45 }]),
  tx('2026-06-20', 'Spotify Premium', [{ accountId: 'exp-leisure', amount: 35.90 }, { accountId: 'cc-1', amount: -35.90 }]),
  tx('2026-06-25', 'Posto Ipiranga – Combustível', [{ accountId: 'exp-transport', amount: 180 }, { accountId: 'cc-1', amount: -180 }]),

  // ── Installments ───────────────────────────────────────────────────────────
  ...geladeiraTxs,
  ...celularTxs,
]

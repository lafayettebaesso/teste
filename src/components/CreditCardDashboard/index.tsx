import { useAccountingStore } from '../../store/useAccountingStore'
import { getCreditCardSummary, getInstallmentGroups, getMonthlyFutureCommitments, getInvoiceState } from '../../utils/creditCardUtils'
import { parseDate, formatDateBR, toIso } from '../../utils/dateUtils'
import { formatCurrencyCompact, formatCurrency, getAccountTransactions } from '../../utils/transactionUtils'
import NewTransactionRow from './NewCCTransactionRow'

interface Props {
  accountId: string
}

export default function CreditCardDashboard({ accountId }: Props) {
  const { accounts, transactions } = useAccountingStore()
  const card = accounts.find(a => a.id === accountId)
  if (!card || card.type !== 'credit_card') return null

  const summary = getCreditCardSummary(card, transactions)
  const groups = getInstallmentGroups(card, transactions)
  const monthly = getMonthlyFutureCommitments(card, transactions)

  const ccTxs = getAccountTransactions(accountId, transactions).filter(tx => !tx.installmentGroupId)
  const installmentTxs = getAccountTransactions(accountId, transactions).filter(tx => !!tx.installmentGroupId)

  // Avista transactions in fatura fechada and aberta
  const faturaFechadaItems = ccTxs.filter(tx => getInvoiceState(parseDate(tx.date), card) === 'fatura_fechada')
  const faturaAbertaItems = ccTxs.filter(tx => getInvoiceState(parseDate(tx.date), card) === 'fatura_aberta')

  // Installment transactions in each state
  const instFechada = installmentTxs.filter(tx => getInvoiceState(parseDate(tx.date), card) === 'fatura_fechada')
  const instAberta = installmentTxs.filter(tx => getInvoiceState(parseDate(tx.date), card) === 'fatura_aberta')

  if (!summary) return null

  const pct = Math.min(100, (summary.used / summary.limit) * 100)

  return (
    <div className="flex flex-col h-full overflow-y-auto bg-slate-50">
      {/* Header */}
      <div className="px-6 py-4 bg-white border-b border-slate-200">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-semibold text-slate-900 text-lg">{card.displayName}</h1>
            <p className="text-xs text-slate-500 mt-0.5">Fechamento dia {card.closingDay} · Vencimento dia {card.dueDay}</p>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400 uppercase tracking-wide">Limite disponível</div>
            <div className="text-2xl font-semibold font-mono text-emerald-700">
              R$ {formatCurrencyCompact(summary.available)}
            </div>
            <div className="text-xs text-slate-400">de R$ {formatCurrencyCompact(summary.limit)}</div>
          </div>
        </div>
        {/* Limit bar */}
        <div className="mt-3">
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="flex justify-between text-xs text-slate-400 mt-0.5">
            <span>{pct.toFixed(0)}% utilizado</span>
            <span>R$ {formatCurrencyCompact(summary.used)} em uso</span>
          </div>
        </div>
      </div>

      <div className="flex-1 px-6 py-4 space-y-6">
        {/* 3-column state cards */}
        <div className="grid grid-cols-3 gap-4">
          <StateCard
            label="Fatura Fechada"
            subtitle={`Vence ${formatDateBR(toIso(summary.dueDate))}`}
            amount={summary.faturaFechada}
            color="red"
          />
          <StateCard
            label="Fatura Aberta"
            subtitle={`Fecha ${formatDateBR(toIso(summary.nextClosingDate))}`}
            amount={summary.faturaAberta}
            color="amber"
          />
          <StateCard
            label="A Vencer"
            subtitle="Parcelas futuras"
            amount={summary.aVencer}
            color="blue"
          />
        </div>

        {/* Fatura Fechada detail */}
        {(faturaFechadaItems.length > 0 || instFechada.length > 0) && (
          <Section title="Fatura Fechada" badge={`R$ ${formatCurrencyCompact(summary.faturaFechada)}`} badgeColor="red">
            <TxList transactions={[...faturaFechadaItems, ...instFechada]} cardId={accountId} accounts={accounts} />
          </Section>
        )}

        {/* Fatura Aberta detail */}
        <Section title="Fatura Aberta" badge={`R$ ${formatCurrencyCompact(summary.faturaAberta)}`} badgeColor="amber">
          <TxList transactions={[...faturaAbertaItems, ...instAberta]} cardId={accountId} accounts={accounts} />
          <div className="mt-2 border-t border-slate-100 pt-2">
            <NewCCRow cardId={accountId} />
          </div>
        </Section>

        {/* Installment groups */}
        {groups.length > 0 && (
          <Section title="Compras Parceladas" badge={`${groups.length} compra${groups.length > 1 ? 's' : ''}`} badgeColor="violet">
            <div className="space-y-2">
              {groups.map(g => {
                const paid = g.older.length
                const total = g.totalInstallments.length
                const nextPending = [...g.closed, ...g.open, ...g.pending].sort((a, b) => a.date.localeCompare(b.date))[0]
                return (
                  <div key={g.groupId} className="bg-white border border-slate-200 rounded-lg p-3 text-sm">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-medium text-slate-900">{g.description}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {paid} de {total} parcelas pagas · R$ {formatCurrencyCompact(g.amountPerInstallment)}/mês
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-semibold text-slate-700">
                          R$ {formatCurrencyCompact(g.amountPerInstallment * (total - paid))}
                        </div>
                        <div className="text-xs text-slate-400">restante</div>
                      </div>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-2 h-1 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-violet-400 rounded-full" style={{ width: `${(paid / total) * 100}%` }} />
                    </div>
                    {nextPending && (
                      <div className="mt-1.5 text-xs text-slate-500">
                        Próxima: {nextPending.installmentNumber}/{total} em {formatDateBR(nextPending.date)} · R$ {formatCurrencyCompact(g.amountPerInstallment)}
                        {g.closed.includes(nextPending) && <span className="ml-1 text-red-500">(na fatura fechada)</span>}
                        {g.open.includes(nextPending) && <span className="ml-1 text-amber-500">(fatura aberta)</span>}
                        {g.pending.includes(nextPending) && <span className="ml-1 text-blue-500">(a vencer)</span>}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </Section>
        )}

        {/* Future commitments */}
        {monthly.length > 0 && (
          <Section title="Compromissos Futuros" badge="Próximos 6 meses" badgeColor="blue">
            <div className="space-y-1">
              {monthly.map(b => (
                <div key={b.month} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                  <span className="text-sm capitalize text-slate-700">{b.month}</span>
                  <span className="font-mono font-semibold text-sm text-blue-700">
                    R$ {formatCurrencyCompact(b.amount)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 font-semibold text-sm">
                <span className="text-slate-700">Total</span>
                <span className="font-mono text-blue-900">
                  R$ {formatCurrencyCompact(monthly.reduce((s, b) => s + b.amount, 0))}
                </span>
              </div>
            </div>
          </Section>
        )}
      </div>
    </div>
  )
}

function StateCard({ label, subtitle, amount, color }: { label: string; subtitle: string; amount: number; color: 'red' | 'amber' | 'blue' }) {
  const colors = {
    red: 'bg-red-50 border-red-200 text-red-700',
    amber: 'bg-amber-50 border-amber-200 text-amber-700',
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
  }
  const amtColors = { red: 'text-red-800', amber: 'text-amber-800', blue: 'text-blue-800' }
  return (
    <div className={`border rounded-lg p-3 ${colors[color]}`}>
      <div className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</div>
      <div className={`text-xl font-semibold font-mono mt-1 ${amtColors[color]}`}>
        R$ {formatCurrencyCompact(amount)}
      </div>
      <div className="text-xs opacity-60 mt-0.5">{subtitle}</div>
    </div>
  )
}

function Section({ title, badge, badgeColor, children }: {
  title: string; badge: string; badgeColor: 'red' | 'amber' | 'blue' | 'violet'; children: React.ReactNode
}) {
  const badgeColors = {
    red: 'bg-red-100 text-red-700',
    amber: 'bg-amber-100 text-amber-700',
    blue: 'bg-blue-100 text-blue-700',
    violet: 'bg-violet-100 text-violet-700',
  }
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <h2 className="font-semibold text-slate-800 text-sm">{title}</h2>
        <span className={`text-xs px-1.5 py-0.5 rounded font-mono ${badgeColors[badgeColor]}`}>{badge}</span>
      </div>
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {children}
      </div>
    </div>
  )
}

function TxList({ transactions, cardId, accounts }: { transactions: any[]; cardId: string; accounts: any[] }) {
  if (transactions.length === 0) {
    return <div className="px-4 py-3 text-sm text-slate-400 italic">Nenhuma transação</div>
  }
  return (
    <div>
      {transactions.sort((a, b) => a.date.localeCompare(b.date)).map((tx: any) => {
        const posting = tx.postings.find((p: any) => p.accountId === cardId)
        const debt = posting ? -posting.amount : 0
        const otherAccounts = tx.postings
          .filter((p: any) => p.accountId !== cardId)
          .map((p: any) => accounts.find((a: any) => a.id === p.accountId)?.displayName ?? p.accountId)
        return (
          <div key={tx.id} className="flex items-center px-4 py-2 border-b border-slate-100 last:border-0 text-sm hover:bg-slate-50">
            <div className="flex-1">
              <span className="text-slate-700">
                {tx.installmentGroupId
                  ? `${tx.description.replace(/ \(\d+\/\d+\)$/, '')} (${tx.installmentNumber}/${tx.installmentTotal})`
                  : tx.description}
              </span>
              {otherAccounts.length > 0 && (
                <span className="text-xs text-slate-400 ml-2">{otherAccounts.join(', ')}</span>
              )}
            </div>
            <div className="text-xs text-slate-400 mr-4 font-mono">{formatDateBR(tx.date)}</div>
            <div className="font-mono text-sm text-red-600 font-semibold">
              R$ {formatCurrencyCompact(debt)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function NewCCRow({ cardId }: { cardId: string }) {
  return (
    <div className="px-4 py-1">
      <NewCCTransactionRow cardId={cardId} />
    </div>
  )
}

// Inline component to avoid circular import
function NewCCTransactionRow({ cardId }: { cardId: string }) {
  return <NewTransactionRow cardId={cardId} />
}

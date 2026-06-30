import { useAccountingStore } from '../../store/useAccountingStore'
import { getAccountTransactions, getAccountBalance, buildDescriptionMemory, formatCurrencyCompact } from '../../utils/transactionUtils'
import TransactionRow from './TransactionRow'
import NewTransactionRow from './NewTransactionRow'

interface Props {
  homeAccountId: string
  title?: string
}

export default function TransactionRegister({ homeAccountId, title }: Props) {
  const { accounts, transactions } = useAccountingStore()
  const homeAccount = accounts.find(a => a.id === homeAccountId)
  const accountTxs = getAccountTransactions(homeAccountId, transactions)
  const descMemory = buildDescriptionMemory(transactions, homeAccountId)

  // Compute running balance per transaction
  let runningBalance = 0
  const txsWithBalance = accountTxs.map(tx => {
    const posting = tx.postings.find(p => p.accountId === homeAccountId)
    runningBalance += posting?.amount ?? 0
    return { tx, balance: runningBalance }
  })

  const finalBalance = getAccountBalance(homeAccountId, transactions)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-slate-200 bg-white shrink-0">
        <div>
          <h1 className="font-semibold text-slate-900">{title ?? homeAccount?.displayName ?? 'Conta'}</h1>
          <p className="text-xs text-slate-500">{homeAccount?.name}</p>
        </div>
        <div className="text-right">
          <div className="text-xs text-slate-500 uppercase tracking-wide">Saldo atual</div>
          <div className={`text-lg font-semibold font-mono tabular-nums ${finalBalance >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
            R$ {formatCurrencyCompact(finalBalance)}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        <table className="w-full border-collapse text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-100 border-b border-slate-200">
              <th className="px-2 py-1.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide border-r border-slate-200 w-24">Data</th>
              <th className="px-2 py-1.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide border-r border-slate-200">Descrição</th>
              <th className="px-2 py-1.5 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide border-r border-slate-200">Conta Contrapartida</th>
              <th className="px-2 py-1.5 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide border-r border-slate-200 w-28">Saída</th>
              <th className="px-2 py-1.5 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide border-r border-slate-200 w-28">Entrada</th>
              <th className="px-2 py-1.5 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide w-28">Saldo</th>
              <th className="px-2 py-1.5 w-40"></th>
            </tr>
          </thead>
          <tbody>
            {txsWithBalance.map(({ tx, balance }, i) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                homeAccountId={homeAccountId}
                balance={balance}
                rowIndex={i}
              />
            ))}
            <NewTransactionRow
              homeAccountId={homeAccountId}
              descriptionMemory={descMemory}
            />
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="px-6 py-2 border-t border-slate-200 bg-slate-50 text-xs text-slate-400 shrink-0">
        Tab → avança campo · Enter → confirma lançamento · clique em linha existente para editar
      </div>
    </div>
  )
}

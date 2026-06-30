import { useAccountingStore } from '../../store/useAccountingStore'
import { ViewState, Account } from '../../types'

const typeLabel: Record<string, string> = {
  checking: '🏦',
  credit_card: '💳',
  expense: '↗',
  income: '↙',
}

function AccountItem({ account, isActive, onClick }: { account: Account; isActive: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors
        ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'}`}
    >
      <span className="text-xs">{typeLabel[account.type] ?? '•'}</span>
      <span className="truncate">{account.displayName}</span>
    </button>
  )
}

function SectionHeader({ label }: { label: string }) {
  return (
    <div className="px-3 pt-4 pb-1 text-xs font-semibold text-slate-500 uppercase tracking-wider">
      {label}
    </div>
  )
}

export default function Sidebar() {
  const { accounts, view, setView } = useAccountingStore()

  const checkingAccounts = accounts.filter(a => a.type === 'checking')
  const creditCards = accounts.filter(a => a.type === 'credit_card')

  function isActive(v: ViewState): boolean {
    return JSON.stringify(view) === JSON.stringify(v)
  }

  return (
    <aside className="w-52 shrink-0 bg-slate-900 flex flex-col h-screen overflow-y-auto">
      <div className="px-4 py-4 border-b border-slate-700">
        <span className="text-white font-semibold text-sm tracking-tight">Contabilidade</span>
        <span className="block text-slate-400 text-xs mt-0.5">Partida Dupla</span>
      </div>

      <nav className="flex-1 px-2 py-2 space-y-0.5">
        <button
          onClick={() => setView({ type: 'register' })}
          className={`w-full text-left flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors
            ${isActive({ type: 'register' }) ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'}`}
        >
          <span className="text-xs">📒</span>
          <span>Lançamentos</span>
        </button>

        {checkingAccounts.length > 0 && (
          <>
            <SectionHeader label="Conta Corrente" />
            {checkingAccounts.map(a => (
              <AccountItem
                key={a.id}
                account={a}
                isActive={isActive({ type: 'checking', accountId: a.id })}
                onClick={() => setView({ type: 'checking', accountId: a.id })}
              />
            ))}
          </>
        )}

        {creditCards.length > 0 && (
          <>
            <SectionHeader label="Cartões" />
            {creditCards.map(a => (
              <AccountItem
                key={a.id}
                account={a}
                isActive={isActive({ type: 'credit-card', accountId: a.id })}
                onClick={() => setView({ type: 'credit-card', accountId: a.id })}
              />
            ))}
          </>
        )}

        <SectionHeader label="Configurações" />
        <button
          onClick={() => setView({ type: 'account-config' })}
          className={`w-full text-left flex items-center gap-2 px-3 py-1.5 rounded text-sm transition-colors
            ${view.type === 'account-config' ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'}`}
        >
          <span className="text-xs">⚙</span>
          <span>Nova Conta</span>
        </button>
      </nav>
    </aside>
  )
}

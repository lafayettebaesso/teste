import { useAccountingStore } from './store/useAccountingStore'
import Sidebar from './components/Layout/Sidebar'
import TransactionRegister from './components/TransactionRegister'
import CreditCardDashboard from './components/CreditCardDashboard'
import AccountConfig from './components/AccountConfig'

export default function App() {
  const { view, accounts } = useAccountingStore()

  function renderMain() {
    switch (view.type) {
      case 'register': {
        const checking = accounts.find(a => a.type === 'checking')
        if (!checking) return <div className="p-6 text-slate-500">Nenhuma conta corrente cadastrada.</div>
        return (
          <TransactionRegister
            homeAccountId={checking.id}
            title="Lançamentos"
          />
        )
      }
      case 'checking':
        return <TransactionRegister homeAccountId={view.accountId} />
      case 'credit-card':
        return <CreditCardDashboard accountId={view.accountId} />
      case 'account-config':
        return <AccountConfig />
    }
  }

  return (
    <div className="flex h-screen bg-white overflow-hidden">
      <Sidebar />
      <main className="flex-1 overflow-hidden flex flex-col">
        {renderMain()}
      </main>
    </div>
  )
}

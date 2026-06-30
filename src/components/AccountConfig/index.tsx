import { useState } from 'react'
import { AccountType } from '../../types'
import { useAccountingStore } from '../../store/useAccountingStore'

export default function AccountConfig() {
  const { addAccount } = useAccountingStore()
  const [name, setName] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [type, setType] = useState<AccountType>('checking')
  const [limit, setLimit] = useState('')
  const [closingDay, setClosingDay] = useState('10')
  const [dueDay, setDueDay] = useState('17')
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')

  const typeOptions: { value: AccountType; label: string; desc: string }[] = [
    { value: 'checking', label: 'Conta Corrente', desc: 'Conta bancária, dinheiro, poupança' },
    { value: 'credit_card', label: 'Cartão de Crédito', desc: 'Cartão com limite, fechamento e vencimento' },
    { value: 'expense', label: 'Despesa', desc: 'Categoria de gasto' },
    { value: 'income', label: 'Receita', desc: 'Fonte de renda' },
  ]

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!displayName.trim()) { setError('Nome de exibição obrigatório'); return }
    if (!name.trim()) { setError('Nome completo obrigatório'); return }
    if (type === 'credit_card') {
      if (!limit || isNaN(parseFloat(limit))) { setError('Limite obrigatório para cartão'); return }
    }

    addAccount({
      name,
      displayName,
      type,
      ...(type === 'credit_card' ? {
        limit: parseFloat(limit),
        closingDay: parseInt(closingDay),
        dueDay: parseInt(dueDay),
      } : {}),
    })
    setSuccess(true)
    setName('')
    setDisplayName('')
    setType('checking')
    setLimit('')
    setClosingDay('10')
    setDueDay('17')
    setTimeout(() => setSuccess(false), 3000)
  }

  return (
    <div className="max-w-lg mx-auto px-6 py-8">
      <h1 className="text-xl font-semibold text-slate-900 mb-1">Nova Conta</h1>
      <p className="text-sm text-slate-500 mb-6">Cadastre uma conta corrente, cartão de crédito, categoria de despesa ou receita.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Type */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Tipo de Conta</label>
          <div className="grid grid-cols-2 gap-2">
            {typeOptions.map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setType(opt.value)}
                className={`text-left border rounded-lg p-3 transition-colors ${
                  type === opt.value
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="font-medium text-sm">{opt.label}</div>
                <div className="text-xs mt-0.5 opacity-60">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Display name */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
            Nome de Exibição
          </label>
          <input
            type="text"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            placeholder="ex: Nubank, Bradesco, Alimentação"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200"
          />
        </div>

        {/* Full name */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
            Nome Completo (caminho)
          </label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="ex: Ativos:Banco:Nubank"
            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-1 focus:ring-indigo-200 font-mono"
          />
          <p className="text-xs text-slate-400 mt-1">Use : para hierarquia, ex: Despesas:Moradia:Aluguel</p>
        </div>

        {/* Credit card fields */}
        {type === 'credit_card' && (
          <div className="space-y-3 border border-slate-200 rounded-lg p-4 bg-slate-50">
            <div className="text-xs font-semibold text-slate-600 uppercase tracking-wide">Configurações do Cartão</div>
            <div>
              <label className="block text-xs text-slate-600 mb-1">Limite (R$)</label>
              <input
                type="number"
                min={0}
                step={0.01}
                value={limit}
                onChange={e => setLimit(e.target.value)}
                placeholder="5000.00"
                className="w-full border border-slate-200 rounded px-3 py-1.5 text-sm outline-none focus:border-indigo-400"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-600 mb-1">Dia de Fechamento</label>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={closingDay}
                  onChange={e => setClosingDay(e.target.value)}
                  className="w-full border border-slate-200 rounded px-3 py-1.5 text-sm outline-none focus:border-indigo-400"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-600 mb-1">Dia de Vencimento</label>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={dueDay}
                  onChange={e => setDueDay(e.target.value)}
                  className="w-full border border-slate-200 rounded px-3 py-1.5 text-sm outline-none focus:border-indigo-400"
                />
              </div>
            </div>
          </div>
        )}

        {/* Error / Success */}
        {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</div>}
        {success && <div className="text-sm text-emerald-600 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">✓ Conta criada com sucesso!</div>}

        <button
          type="submit"
          className="w-full bg-indigo-600 text-white rounded-lg py-2 text-sm font-medium hover:bg-indigo-700 transition-colors"
        >
          Criar Conta
        </button>
      </form>
    </div>
  )
}

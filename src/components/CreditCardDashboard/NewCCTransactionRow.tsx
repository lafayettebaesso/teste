import { useRef, useState, KeyboardEvent } from 'react'
import { Account } from '../../types'
import Autocomplete from '../ui/Autocomplete'
import { today, getInstallmentDueDate, toIso } from '../../utils/dateUtils'
import { genId } from '../../utils/transactionUtils'
import { useAccountingStore } from '../../store/useAccountingStore'

interface Props {
  cardId: string
}

export default function NewCCTransactionRow({ cardId }: Props) {
  const { accounts, addTransaction } = useAccountingStore()
  const [date, setDate] = useState(today())
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [categoryLabel, setCategoryLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [installments, setInstallments] = useState(1)
  const [error, setError] = useState('')

  const descRef = useRef<HTMLInputElement>(null)
  const amtRef = useRef<HTMLInputElement>(null)

  const card = accounts.find(a => a.id === cardId)
  const expenseAccounts = accounts.filter(a => a.type === 'expense')

  function commit() {
    setError('')
    const parsed = parseFloat(amount.replace(',', '.'))
    if (!description.trim()) { setError('Descrição obrigatória'); return }
    if (!categoryId) { setError('Categoria obrigatória'); return }
    if (isNaN(parsed) || parsed <= 0) { setError('Valor inválido'); return }

    const groupId = installments > 1 ? genId() : undefined
    const purchase = new Date(date.replace(/-/g, '/'))
    const closingDay = card?.closingDay ?? 10
    const per = Math.round((parsed / installments) * 100) / 100

    for (let i = 0; i < installments; i++) {
      const dueDate = getInstallmentDueDate(purchase, closingDay, i)
      addTransaction({
        date: installments > 1 ? toIso(dueDate) : date,
        description: installments > 1 ? `${description} (${i + 1}/${installments})` : description,
        postings: [
          { accountId: categoryId, amount: per },
          { accountId: cardId, amount: -per },
        ],
        installmentGroupId: groupId,
        installmentNumber: installments > 1 ? i + 1 : undefined,
        installmentTotal: installments > 1 ? installments : undefined,
      })
    }

    setDate(today())
    setDescription('')
    setCategoryId('')
    setCategoryLabel('')
    setAmount('')
    setInstallments(1)
  }

  return (
    <div className="flex items-center gap-2 flex-wrap py-1">
      <input
        type="date"
        value={date}
        onChange={e => setDate(e.target.value)}
        className="text-xs border border-slate-200 rounded px-1.5 py-0.5 outline-none focus:border-indigo-400"
      />
      <div className="flex-1 min-w-32">
        <input
          ref={descRef}
          type="text"
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Descrição…"
          className="w-full text-sm border border-slate-200 rounded px-2 py-0.5 outline-none focus:border-indigo-400"
          onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') commit() }}
        />
      </div>
      <div className="w-44">
        <Autocomplete
          items={expenseAccounts}
          getLabel={a => a.displayName}
          value={categoryLabel}
          onChange={v => { setCategoryLabel(v); setCategoryId('') }}
          onSelect={(a: Account) => { setCategoryId(a.id); setCategoryLabel(a.displayName) }}
          placeholder="Categoria…"
          className="text-sm border border-slate-200 rounded px-2 py-0.5 focus:border-indigo-400"
        />
      </div>
      <input
        ref={amtRef}
        type="text"
        inputMode="decimal"
        value={amount}
        onChange={e => setAmount(e.target.value)}
        placeholder="0,00"
        className="w-24 text-sm text-right font-mono border border-slate-200 rounded px-2 py-0.5 outline-none focus:border-indigo-400"
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') commit() }}
      />
      <div className="flex items-center gap-1">
        <span className="text-xs text-slate-500">Parcelas:</span>
        <input
          type="number"
          min={1}
          max={48}
          value={installments}
          onChange={e => setInstallments(Number(e.target.value))}
          className="w-12 text-xs text-center border border-slate-200 rounded px-1 py-0.5 outline-none focus:border-indigo-400"
        />
      </div>
      <button
        type="button"
        onClick={commit}
        className="text-xs bg-indigo-600 text-white px-2 py-1 rounded hover:bg-indigo-700"
      >
        + Lançar
      </button>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </div>
  )
}

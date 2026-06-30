import { useState, useRef, KeyboardEvent } from 'react'
import { Transaction, Account } from '../../types'
import { formatDateBR } from '../../utils/dateUtils'
import { formatCurrencyCompact } from '../../utils/transactionUtils'
import Autocomplete from '../ui/Autocomplete'
import { useAccountingStore } from '../../store/useAccountingStore'

interface Props {
  tx: Transaction
  homeAccountId: string
  balance: number
  rowIndex: number
}

export default function TransactionRow({ tx, homeAccountId, balance, rowIndex }: Props) {
  const { accounts, updateTransaction, deleteTransaction } = useAccountingStore()
  const [editing, setEditing] = useState(false)
  const [editDate, setEditDate] = useState(tx.date)
  const [editDesc, setEditDesc] = useState(tx.description)
  const [editAmount, setEditAmount] = useState('')
  const [editCounterId, setEditCounterId] = useState('')
  const [editCounterLabel, setEditCounterLabel] = useState('')
  const descEditRef = useRef<HTMLInputElement>(null)

  const homePosting = tx.postings.find(p => p.accountId === homeAccountId)
  const counterPostings = tx.postings.filter(p => p.accountId !== homeAccountId)
  const counterAccounts = counterPostings.map(p => accounts.find(a => a.id === p.accountId)).filter(Boolean) as Account[]
  const counterLabel = counterAccounts.length === 1 ? counterAccounts[0].displayName : counterAccounts.length > 1 ? '(split)' : '—'
  const isInstallment = !!tx.installmentGroupId

  const netAmount = homePosting?.amount ?? 0
  const isOut = netAmount < 0
  const isIn = netAmount > 0

  function startEdit() {
    setEditing(true)
    setEditDate(tx.date)
    setEditDesc(tx.description)
    const counter = counterAccounts[0]
    if (counter) {
      setEditCounterId(counter.id)
      setEditCounterLabel(counter.displayName)
    }
    setEditAmount(Math.abs(netAmount).toFixed(2))
    setTimeout(() => descEditRef.current?.focus(), 0)
  }

  function saveEdit() {
    const parsed = parseFloat(editAmount.replace(',', '.'))
    if (isNaN(parsed)) { setEditing(false); return }

    const counter = accounts.find(a => a.id === editCounterId)
    const isIncome = counter?.type === 'income'
    const isCC = counter?.type === 'credit_card'

    let homeAmt: number, counterAmt: number
    if (isIncome) { homeAmt = parsed; counterAmt = -parsed }
    else if (isCC) { homeAmt = -parsed; counterAmt = parsed }
    else { homeAmt = -parsed; counterAmt = parsed }

    updateTransaction(tx.id, {
      date: editDate,
      description: editDesc,
      postings: [
        { accountId: homeAccountId, amount: homeAmt },
        { accountId: editCounterId || counterPostings[0]?.accountId || '', amount: counterAmt },
      ],
    })
    setEditing(false)
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') saveEdit()
    if (e.key === 'Escape') setEditing(false)
  }

  const rowBg = rowIndex % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'

  if (editing && !isInstallment) {
    return (
      <tr className="bg-yellow-50 border-l-2 border-yellow-400">
        <td className="px-2 py-0.5 border-r border-slate-200 w-24">
          <input
            type="date"
            value={editDate}
            onChange={e => setEditDate(e.target.value)}
            onKeyDown={handleKey}
            className="w-full bg-transparent text-xs outline-none"
          />
        </td>
        <td className="px-2 py-0.5 border-r border-slate-200">
          <input
            ref={descEditRef}
            type="text"
            value={editDesc}
            onChange={e => setEditDesc(e.target.value)}
            onKeyDown={handleKey}
            className="w-full bg-transparent text-sm outline-none"
          />
        </td>
        <td className="px-2 py-0.5 border-r border-slate-200">
          <Autocomplete
            items={accounts.filter(a => a.id !== homeAccountId)}
            getLabel={a => a.displayName}
            value={editCounterLabel}
            onChange={v => { setEditCounterLabel(v); setEditCounterId('') }}
            onSelect={a => { setEditCounterId(a.id); setEditCounterLabel(a.displayName) }}
            className="text-sm"
          />
        </td>
        <td className="px-2 py-0.5 border-r border-slate-200 w-28">
          <input
            type="text"
            value={editAmount}
            onChange={e => setEditAmount(e.target.value)}
            onKeyDown={handleKey}
            className="w-full text-right text-sm font-mono outline-none bg-transparent"
          />
        </td>
        <td className="px-2 py-0.5 border-r border-slate-200 w-28"></td>
        <td className="px-2 py-0.5 w-28"></td>
        <td className="px-2 py-0.5 w-40">
          <div className="flex gap-2">
            <button onClick={saveEdit} className="text-xs bg-emerald-600 text-white px-2 py-0.5 rounded">Salvar</button>
            <button onClick={() => setEditing(false)} className="text-xs text-slate-500 hover:text-slate-700">Cancelar</button>
            <button onClick={() => deleteTransaction(tx.id)} className="text-xs text-red-500 hover:text-red-700">Excluir</button>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr
      className={`${rowBg} hover:bg-indigo-50/30 group cursor-pointer border-t border-slate-100`}
      onClick={!isInstallment ? startEdit : undefined}
    >
      {/* Date */}
      <td className="px-2 py-1 border-r border-slate-100 w-24 text-xs text-slate-500 font-mono whitespace-nowrap">
        {formatDateBR(tx.date)}
      </td>

      {/* Description */}
      <td className="px-2 py-1 border-r border-slate-100 min-w-48">
        <div className="flex items-center gap-1.5">
          {isInstallment && (
            <span className="text-xs bg-violet-100 text-violet-600 px-1 rounded font-mono whitespace-nowrap">
              {tx.installmentNumber}/{tx.installmentTotal}
            </span>
          )}
          <span className="text-sm truncate">{isInstallment ? tx.description.replace(/ \(\d+\/\d+\)$/, '') : tx.description}</span>
        </div>
      </td>

      {/* Counter account */}
      <td className="px-2 py-1 border-r border-slate-100 min-w-44 text-sm text-slate-500 truncate">
        {counterLabel}
      </td>

      {/* Out */}
      <td className="px-2 py-1 border-r border-slate-100 w-28 text-right font-mono text-sm tabular-nums">
        {isOut && <span className="text-red-600">{formatCurrencyCompact(Math.abs(netAmount))}</span>}
      </td>

      {/* In */}
      <td className="px-2 py-1 border-r border-slate-100 w-28 text-right font-mono text-sm tabular-nums">
        {isIn && <span className="text-emerald-600">{formatCurrencyCompact(netAmount)}</span>}
      </td>

      {/* Balance */}
      <td className="px-2 py-1 w-28 text-right font-mono text-sm tabular-nums">
        <span className={balance >= 0 ? 'text-slate-700' : 'text-red-600'}>
          {formatCurrencyCompact(balance)}
        </span>
      </td>

      {/* Edit hint */}
      <td className="px-2 py-1 w-40">
        {!isInstallment && (
          <span className="text-xs text-slate-300 group-hover:text-slate-400">clique para editar</span>
        )}
        {isInstallment && (
          <span className="text-xs text-violet-400">parcelamento</span>
        )}
      </td>
    </tr>
  )
}

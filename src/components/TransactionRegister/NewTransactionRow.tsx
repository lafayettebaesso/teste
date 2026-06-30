import { useRef, useState, KeyboardEvent } from 'react'
import { Account } from '../../types'
import Autocomplete from '../ui/Autocomplete'
import { formatDateBR, today } from '../../utils/dateUtils'
import { getInstallmentDueDate, toIso } from '../../utils/dateUtils'
import { genId } from '../../utils/transactionUtils'
import { useAccountingStore } from '../../store/useAccountingStore'

interface DescSuggestion {
  description: string
  counterAccountId: string
  amount: number
}

interface Props {
  homeAccountId: string
  descriptionMemory: Map<string, { counterAccountId: string; amount: number }>
  onCommit?: () => void
}

export default function NewTransactionRow({ homeAccountId, descriptionMemory, onCommit }: Props) {
  const { accounts, addTransaction } = useAccountingStore()
  const [date, setDate] = useState(today())
  const [description, setDescription] = useState('')
  const [counterAccountId, setCounterAccountId] = useState('')
  const [counterAccountLabel, setCounterAccountLabel] = useState('')
  const [amount, setAmount] = useState('')
  const [installments, setInstallments] = useState(1)
  const [error, setError] = useState('')
  const [isSplit, setIsSplit] = useState(false)
  const [splitRows, setSplitRows] = useState<{ accountId: string; label: string; amount: string }[]>([
    { accountId: '', label: '', amount: '' },
    { accountId: '', label: '', amount: '' },
  ])

  const dateRef = useRef<HTMLInputElement>(null)
  const descRef = useRef<HTMLInputElement>(null)
  const acctRef = useRef<HTMLInputElement>(null)
  const amtRef = useRef<HTMLInputElement>(null)

  const counterAccounts = accounts.filter(a => a.id !== homeAccountId)
  const homeAccount = accounts.find(a => a.id === homeAccountId)
  const selectedCounter = accounts.find(a => a.id === counterAccountId)
  const isCreditCard = selectedCounter?.type === 'credit_card'

  // Description suggestions
  const descSuggestions: DescSuggestion[] = Array.from(descriptionMemory.entries())
    .filter(([desc]) => desc.includes(description.toLowerCase()))
    .map(([desc, data]) => ({ description: desc, ...data }))

  function applyDescSuggestion(s: DescSuggestion) {
    setDescription(s.description)
    const acct = accounts.find(a => a.id === s.counterAccountId)
    if (acct) {
      setCounterAccountId(acct.id)
      setCounterAccountLabel(acct.displayName)
    }
    setAmount(String(s.amount))
    setTimeout(() => amtRef.current?.focus(), 0)
  }

  function applyAccountSelect(account: Account) {
    setCounterAccountId(account.id)
    setCounterAccountLabel(account.displayName)
    if (!isCreditCard) setInstallments(1)
    setTimeout(() => amtRef.current?.focus(), 0)
  }

  function handleDateKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Tab') { e.preventDefault(); descRef.current?.focus() }
    if (e.key === 'Enter') descRef.current?.focus()
  }

  function handleAmtKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || (e.key === 'Tab' && !isCreditCard)) {
      e.preventDefault()
      commit()
    }
  }

  function commit() {
    setError('')
    const parsedAmount = parseFloat(amount.replace(',', '.'))
    if (!description.trim()) { setError('Descrição obrigatória'); return }
    if (!counterAccountId) { setError('Conta obrigatória'); return }
    if (isNaN(parsedAmount) || parsedAmount <= 0) { setError('Valor inválido'); return }

    const homeAccount = accounts.find(a => a.id === homeAccountId)
    const isHomeAsset = homeAccount?.type === 'checking'
    const counterIsIncome = selectedCounter?.type === 'income'
    const counterIsCC = selectedCounter?.type === 'credit_card'

    if (isSplit) {
      commitSplit(parsedAmount)
      return
    }

    if (counterIsCC && installments > 1) {
      // Create N installment transactions against the credit card
      // Need an expense account – use a placeholder or ask user
      // For the MVP, we treat the home account as expense side
      const purchase = new Date(date.replace(/-/g, '/'))
      for (let i = 0; i < installments; i++) {
        const dueDate = getInstallmentDueDate(purchase, selectedCounter?.closingDay ?? 10, i)
        const per = Math.round((parsedAmount / installments) * 100) / 100
        addTransaction({
          date: toIso(dueDate),
          description: `${description} (${i + 1}/${installments})`,
          postings: [
            { accountId: 'exp-food', amount: per },  // default to generic expense
            { accountId: counterAccountId, amount: -per },
          ],
          installmentGroupId: genId(),
          installmentNumber: i + 1,
          installmentTotal: installments,
        })
      }
    } else {
      // Simple 2-leg transaction
      let homeAmount: number
      let counterAmount: number

      if (counterIsIncome) {
        // Dr home +amount, Cr income -amount
        homeAmount = parsedAmount
        counterAmount = -parsedAmount
      } else if (counterIsCC) {
        // Paying off CC: Dr CC +amount, Cr home -amount
        homeAmount = -parsedAmount
        counterAmount = parsedAmount
      } else {
        // Dr expense +amount, Cr home -amount (expense paid by home)
        homeAmount = -parsedAmount
        counterAmount = parsedAmount
      }

      addTransaction({
        date,
        description,
        postings: [
          { accountId: homeAccountId, amount: homeAmount },
          { accountId: counterAccountId, amount: counterAmount },
        ],
      })
    }

    // Reset row
    setDate(today())
    setDescription('')
    setCounterAccountId('')
    setCounterAccountLabel('')
    setAmount('')
    setInstallments(1)
    onCommit?.()
    setTimeout(() => dateRef.current?.focus(), 0)
  }

  function commitSplit(totalAmount: number) {
    const filled = splitRows.filter(r => r.accountId && r.amount)
    const sum = filled.reduce((s, r) => s + parseFloat(r.amount.replace(',', '.') || '0'), 0)
    if (Math.abs(sum - totalAmount) > 0.01) {
      setError(`Split não fecha: R$${sum.toFixed(2)} ≠ R$${totalAmount.toFixed(2)}`)
      return
    }
    addTransaction({
      date,
      description,
      postings: filled.map(r => ({
        accountId: r.accountId,
        amount: parseFloat(r.amount.replace(',', '.')) * (r.accountId === homeAccountId ? -1 : 1),
      })),
    })
    setIsSplit(false)
    setDate(today())
    setDescription('')
    setCounterAccountId('')
    setCounterAccountLabel('')
    setAmount('')
  }

  const isBalanced = (() => {
    const v = parseFloat(amount.replace(',', '.'))
    return !isNaN(v) && v > 0 && counterAccountId !== ''
  })()

  return (
    <>
      <tr className="bg-indigo-50/50 border-t-2 border-indigo-200">
        {/* Date */}
        <td className="px-2 py-1 border-r border-slate-200 w-24">
          <input
            ref={dateRef}
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            onKeyDown={handleDateKey}
            className="w-full bg-transparent text-xs outline-none focus:text-indigo-700"
          />
        </td>

        {/* Description */}
        <td className="px-2 py-1 border-r border-slate-200 min-w-48">
          <Autocomplete
            inputRef={descRef}
            items={descSuggestions}
            getLabel={s => s.description}
            getSecondary={s => {
              const acct = accounts.find(a => a.id === s.counterAccountId)
              return acct ? `${acct.displayName} · R$${s.amount.toFixed(2)}` : ''
            }}
            value={description}
            onChange={setDescription}
            onSelect={applyDescSuggestion}
            placeholder="Descrição…"
            className="text-sm"
            onKeyDown={e => { if (e.key === 'Tab') { e.preventDefault(); acctRef.current?.focus() } }}
          />
        </td>

        {/* Counter account */}
        <td className="px-2 py-1 border-r border-slate-200 min-w-44">
          <Autocomplete
            inputRef={acctRef}
            items={counterAccounts}
            getLabel={a => a.displayName}
            getSecondary={a => a.name}
            value={counterAccountLabel}
            onChange={v => { setCounterAccountLabel(v); setCounterAccountId('') }}
            onSelect={applyAccountSelect}
            placeholder="Conta contrapartida…"
            className="text-sm"
            onKeyDown={e => { if (e.key === 'Tab') { e.preventDefault(); amtRef.current?.focus() } }}
          />
        </td>

        {/* Amount out */}
        <td className="px-2 py-1 border-r border-slate-200 w-28">
          <div className="flex items-center gap-1">
            <input
              ref={amtRef}
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              onKeyDown={handleAmtKey}
              placeholder="0,00"
              className="w-full bg-transparent text-sm text-right outline-none font-mono tabular-nums"
            />
          </div>
        </td>

        {/* Amount in (blank for new row) */}
        <td className="px-2 py-1 border-r border-slate-200 w-28"></td>

        {/* Balance (blank for new row) */}
        <td className="px-2 py-1 w-28"></td>

        {/* Actions */}
        <td className="px-2 py-1 w-40">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Balance indicator */}
            <span className={`text-xs font-semibold ${isBalanced ? 'text-emerald-600' : 'text-slate-300'}`}>
              {isBalanced ? '✓' : '○'}
            </span>

            {/* Installments when credit card */}
            {isCreditCard && (
              <div className="flex items-center gap-1">
                <span className="text-xs text-slate-500">Parcelas:</span>
                <input
                  type="number"
                  min={1}
                  max={48}
                  value={installments}
                  onChange={e => setInstallments(Number(e.target.value))}
                  onKeyDown={e => { if (e.key === 'Enter') commit() }}
                  className="w-10 text-xs text-center border border-slate-300 rounded px-1 py-0.5 outline-none focus:border-indigo-400"
                />
              </div>
            )}

            {/* Split toggle */}
            <button
              type="button"
              onClick={() => setIsSplit(s => !s)}
              title="Split"
              className={`text-xs px-1.5 py-0.5 rounded ${isSplit ? 'bg-indigo-100 text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
            >
              split
            </button>

            {/* Confirm */}
            <button
              type="button"
              onClick={commit}
              className="text-xs bg-indigo-600 text-white px-2 py-0.5 rounded hover:bg-indigo-700"
            >
              ↵ OK
            </button>
          </div>
          {error && <div className="text-red-500 text-xs mt-0.5">{error}</div>}
        </td>
      </tr>

      {/* Split rows */}
      {isSplit && splitRows.map((row, idx) => (
        <tr key={idx} className="bg-indigo-50/30">
          <td className="px-2 py-0.5 border-r border-slate-200" colSpan={2}>
            <span className="text-xs text-slate-400 pl-6">└ Linha {idx + 1}</span>
          </td>
          <td className="px-2 py-0.5 border-r border-slate-200">
            <Autocomplete
              items={accounts}
              getLabel={a => a.displayName}
              value={row.label}
              onChange={v => setSplitRows(rows => rows.map((r, i) => i === idx ? { ...r, label: v, accountId: '' } : r))}
              onSelect={a => setSplitRows(rows => rows.map((r, i) => i === idx ? { ...r, accountId: a.id, label: a.displayName } : r))}
              placeholder="Conta…"
              className="text-xs"
            />
          </td>
          <td className="px-2 py-0.5 border-r border-slate-200" colSpan={3}>
            <input
              type="text"
              inputMode="decimal"
              value={row.amount}
              onChange={e => setSplitRows(rows => rows.map((r, i) => i === idx ? { ...r, amount: e.target.value } : r))}
              placeholder="0,00"
              className="w-full text-xs text-right font-mono outline-none bg-transparent"
            />
          </td>
          <td className="px-2 py-0.5">
            <button
              type="button"
              onClick={() => setSplitRows(rows => [...rows, { accountId: '', label: '', amount: '' }])}
              className="text-xs text-slate-400 hover:text-slate-600"
            >+ linha</button>
          </td>
        </tr>
      ))}
    </>
  )
}

import { useState, useRef, useEffect, KeyboardEvent } from 'react'
import { fuzzyFilter } from '../../utils/fuzzy'

interface Props<T> {
  items: T[]
  getLabel: (item: T) => string
  getSecondary?: (item: T) => string
  value: string
  onChange: (value: string) => void
  onSelect: (item: T) => void
  placeholder?: string
  className?: string
  inputRef?: React.RefObject<HTMLInputElement | null>
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void
}

export default function Autocomplete<T>({
  items,
  getLabel,
  getSecondary,
  value,
  onChange,
  onSelect,
  placeholder,
  className = '',
  inputRef: externalRef,
  onKeyDown,
}: Props<T>) {
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(0)
  const internalRef = useRef<HTMLInputElement>(null)
  const ref = externalRef ?? internalRef
  const listRef = useRef<HTMLDivElement>(null)

  const filtered = fuzzyFilter(items, getLabel, value)

  useEffect(() => {
    setHighlighted(0)
  }, [value])

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlighted(h => Math.min(h + 1, filtered.length - 1))
      setOpen(true)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlighted(h => Math.max(h - 1, 0))
    } else if (e.key === 'Enter' && open && filtered.length > 0) {
      e.preventDefault()
      onSelect(filtered[highlighted])
      setOpen(false)
    } else if (e.key === 'Escape') {
      setOpen(false)
    } else {
      onKeyDown?.(e)
    }
  }

  return (
    <div className="relative w-full">
      <input
        ref={ref as React.RefObject<HTMLInputElement>}
        type="text"
        value={value}
        placeholder={placeholder}
        className={`w-full bg-transparent outline-none ${className}`}
        onChange={e => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={handleKeyDown}
        autoComplete="off"
      />
      {open && filtered.length > 0 && (
        <div
          ref={listRef}
          className="absolute z-50 mt-0.5 w-72 bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-y-auto text-sm"
        >
          {filtered.map((item, i) => (
            <button
              key={i}
              type="button"
              className={`w-full text-left px-3 py-1.5 flex flex-col ${i === highlighted ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-slate-50'}`}
              onMouseEnter={() => setHighlighted(i)}
              onMouseDown={() => { onSelect(item); setOpen(false) }}
            >
              <span className="font-medium truncate">{getLabel(item)}</span>
              {getSecondary && (
                <span className="text-xs text-slate-400 truncate">{getSecondary(item)}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

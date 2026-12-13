import { useLayoutEffect, useRef } from 'react'
import MathText from './MathText'
import { expressionToLatex } from '../utils/expressionToLatex'

const MAX_LENGTH = 200
const atom = /^(?:[A-Za-z]|(?:\d+(?:\.\d*)?|\.\d+))$/
const controls = [
  { label: 'Insert power', symbol: 'x²', operator: '^' },
  { label: 'Insert fraction', symbol: 'x/y', operator: '/' },
]

export default function ExpressionInput({ value, onChange, disabled, ...inputProps }) {
  const input = useRef(null)
  const caret = useRef(null)
  const preview = expressionToLatex(value)

  useLayoutEffect(() => {
    if (caret.current === null) return
    input.current.focus()
    input.current.setSelectionRange(caret.current, caret.current)
    caret.current = null
  }, [value])

  function insert(operator) {
    let { selectionStart: start, selectionEnd: end } = input.current
    if (start === end && end === value.length) start = 0
    const operand = value.slice(start, end).trim()
    const grouped = atom.test(operand) ? operand : `(${operand})`
    const insertion = `${grouped}${operator}()`
    const next = value.slice(0, start) + insertion + value.slice(end)
    if (next.length > MAX_LENGTH) return
    const position = start + (operand ? insertion.length - 1 : 1)
    if (next === value) {
      input.current.focus()
      input.current.setSelectionRange(position, position)
      return
    }
    caret.current = position
    onChange(next)
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {controls.map(({ label, symbol, operator }) => (
          <button
            key={operator}
            type="button"
            aria-label={label}
            className="btn-secondary min-w-11 min-h-10 px-3 py-1 text-sm"
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => insert(operator)}
          >
            {symbol}
          </button>
        ))}
      </div>
      <input
        ref={input}
        type="text"
        className="input-field w-full"
        placeholder="e.g. x^(1/n) or x/(y+1)"
        {...inputProps}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        maxLength={MAX_LENGTH}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      {preview && (
        <div aria-label="Expression preview" role="group" className="overflow-x-auto px-1 py-2 text-sm">
          <MathText text={`$${preview}$`} />
        </div>
      )}
    </div>
  )
}

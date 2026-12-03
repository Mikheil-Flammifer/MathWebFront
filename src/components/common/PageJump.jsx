import { useEffect, useState } from 'react'

export default function PageJump({ page, totalPages, onChange, disabled = false }) {
  const [value, setValue] = useState(String(page + 1))
  useEffect(() => setValue(String(page + 1)), [page])
  const submit = (event) => {
    event.preventDefault()
    const next = Number(value)
    if (Number.isSafeInteger(next) && next >= 1 && next <= totalPages) onChange(next - 1)
    else setValue(String(page + 1))
  }
  return <form onSubmit={submit} className="flex items-center gap-1 text-sm text-chalk-400">
    <label>Page <input aria-label="Page number" type="number" min="1" max={totalPages} value={value} onChange={(e) => setValue(e.target.value)} disabled={disabled} className="input-field !w-16 !px-2 !py-1 text-center" /></label>
    <span>of {totalPages}</span>
    <button type="submit" disabled={disabled} className="btn-secondary !px-2 !py-1">Go</button>
  </form>
}

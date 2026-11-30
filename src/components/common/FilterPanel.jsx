import { useId, useState } from 'react'
import { ChevronDown, SlidersHorizontal } from 'lucide-react'

export default function FilterPanel({ label, activeCount, onClear, children }) {
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()

  return (
    <section aria-label={`${label} filters`} className="card mb-6 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 flex-1">
          <button type="button" aria-expanded={expanded} aria-controls={panelId} onClick={() => setExpanded((value) => !value)} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg text-left text-base font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-plasma-300 sm:text-lg">
            <SlidersHorizontal size={18} className="shrink-0 text-plasma-300" />
            <span>Filter {label.toLowerCase()}</span>
            {activeCount > 0 && <span className="shrink-0 rounded-full bg-plasma-500/20 px-2 py-0.5 text-xs font-medium text-plasma-200">{activeCount} active</span>}
            <ChevronDown size={18} aria-hidden="true" className={`shrink-0 transition-transform ${expanded ? 'rotate-180' : ''}`} />
          </button>
        </h2>
        <button type="button" onClick={onClear} disabled={activeCount === 0} className="min-h-11 rounded-lg px-2 text-sm font-medium text-plasma-300 hover:text-plasma-200 disabled:opacity-40">Clear filters</button>
      </div>
      <div id={panelId} hidden={!expanded} className="space-y-4 pt-4">
        {children}
      </div>
    </section>
  )
}

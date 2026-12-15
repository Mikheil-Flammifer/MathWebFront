import { useState } from 'react'
import { Link } from 'react-router-dom'
import { diagnosticsAvailable, setDiagnosticsEnabled } from '../../observability/sentry'
import { readDiagnosticsPreference, saveDiagnosticsPreference } from '../../utils/cookiePreferences'

export default function CookiePreferences() {
  const [open, setOpen] = useState(() => diagnosticsAvailable && !readDiagnosticsPreference())
  const [preference, setPreference] = useState(readDiagnosticsPreference)

  function choose(value) {
    saveDiagnosticsPreference(value)
    setPreference(value)
    setOpen(false)
    setDiagnosticsEnabled(value === 'allow')
  }

  if (!diagnosticsAvailable) return null
  if (!open) {
    return <button type="button" className="fixed bottom-2 left-2 z-40 rounded-md bg-space-900 px-2 py-1 text-xs text-chalk-300" onClick={() => setOpen(true)}>Cookie settings</button>
  }

  return (
    <aside aria-label="Cookie settings" className="fixed inset-x-3 bottom-3 z-50 max-w-lg space-y-3 rounded-xl border border-white/10 bg-space-900 p-4 text-sm text-chalk-200 shadow-xl sm:right-auto">
      <h2 className="font-semibold text-white">Cookie settings</h2>
      <p>Essential storage keeps you signed in. You can choose whether to share optional error and performance diagnostics with Sentry. See the <Link to="/privacy" className="underline">Privacy Policy</Link>.</p>
      {preference && <p>Optional diagnostics are {preference === 'allow' ? 'enabled' : 'disabled'}.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={() => choose('deny')}>Reject optional diagnostics</button>
        <button type="button" className="btn-secondary" onClick={() => choose('allow')}>Allow optional diagnostics</button>
      </div>
    </aside>
  )
}

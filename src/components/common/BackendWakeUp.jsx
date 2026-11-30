import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { API_BASE_URL } from '../../utils/constants'

const SHOW_DELAY_MS = 4000
const REQUEST_TIMEOUT_MS = 20000
const RETRY_DELAY_MS = 3000
const MAX_WAIT_MS = 240000

export default function BackendWakeUp() {
  const queryClient = useQueryClient()
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState('checking')
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    let cancelled = false
    let retryTimer
    let timeoutTimer
    let controller
    let wasDelayed = false
    const started = Date.now()
    setStatus('checking')
    setVisible(false)
    const showTimer = setTimeout(() => { if (!cancelled) { wasDelayed = true; setVisible(true) } }, SHOW_DELAY_MS)

    async function check() {
      controller = new AbortController()
      timeoutTimer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
      try {
        // A 401 is fine here: it proves the API is awake without sending cookies.
        const response = await fetch(`${API_BASE_URL}/api/categories`, {
          method: 'GET', credentials: 'omit', cache: 'no-store', signal: controller.signal,
        })
        if (cancelled) return
        if (response.status < 500) {
          clearTimeout(showTimer)
          setStatus('ready')
          if (wasDelayed) queryClient.invalidateQueries()
          return
        }
      } catch {
        if (cancelled) return
      } finally {
        clearTimeout(timeoutTimer)
      }
      wasDelayed = true
      if (Date.now() - started >= MAX_WAIT_MS) {
        setVisible(true)
        setStatus('unavailable')
      } else {
        retryTimer = setTimeout(check, RETRY_DELAY_MS)
      }
    }

    check()
    return () => {
      cancelled = true
      clearTimeout(showTimer)
      clearTimeout(retryTimer)
      clearTimeout(timeoutTimer)
      controller?.abort()
    }
  }, [attempt, queryClient])

  if (!visible || status === 'ready') return null
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-3 top-3 z-[100] mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl border border-amber-300/30 bg-space-800 px-4 py-3 text-sm text-chalk-100 shadow-xl">
      <span>{status === 'unavailable' ? 'The server is taking longer than expected. Please try again.' : 'The server is starting. This may take a few minutes.'}</span>
      {status === 'unavailable' && <button type="button" onClick={() => setAttempt((value) => value + 1)} className="shrink-0 rounded-md px-2 py-1 font-medium text-plasma-300 underline">Retry</button>}
    </div>
  )
}

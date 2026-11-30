import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import BackendWakeUp from './BackendWakeUp'

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals() })

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  render(<QueryClientProvider client={client}><BackendWakeUp /></QueryClientProvider>)
  return invalidate
}

describe('backend startup', () => {
  it('wakes the API without cookies and treats an authentication response as ready', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 401 })
    vi.stubGlobal('fetch', fetchMock)
    await act(async () => { show() })
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/api\/categories$/), expect.objectContaining({ credentials: 'omit', cache: 'no-store' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows startup status and retries a temporary server error', async () => {
    vi.useFakeTimers()
    const fetchMock = vi.fn().mockResolvedValueOnce({ status: 503 }).mockResolvedValueOnce({ status: 503 }).mockResolvedValue({ status: 200 })
    vi.stubGlobal('fetch', fetchMock)
    let invalidate
    await act(async () => { invalidate = show() })
    await act(async () => { await vi.advanceTimersByTimeAsync(4000) })
    expect(screen.getByRole('status')).toHaveTextContent('server is starting')
    await act(async () => { await vi.advanceTimersByTimeAsync(3000) })
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(invalidate).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})

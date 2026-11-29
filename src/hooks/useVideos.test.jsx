import { it, expect, vi } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import useVideos from './useVideos'
import { videoApi } from '../api/videoApi'

vi.mock('../api/videoApi', () => ({ videoApi: { list: vi.fn(async () => ({ data: { data: { page: 0, totalPages: 1, content: [] } } })) } }))

it('combines search and every selected video filter in the list request', async () => {
  function Probe() {
    useVideos({ query: 'math', categoryIds: ['1', '2', '3'], free: 'false', level: 'LEVEL_2_ELEMENTARY', source: 'quest', sort: 'newest' })
    return null
  }
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><Probe /></QueryClientProvider>)
  await waitFor(() => expect(videoApi.list).toHaveBeenCalledWith(0, 12, { keyword: 'math', categoryIds: ['1', '2', '3'], free: 'false', level: 'LEVEL_2_ELEMENTARY', source: 'quest', sort: 'newest' }))
})

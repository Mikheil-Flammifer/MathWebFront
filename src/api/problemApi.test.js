import { describe, expect, it, vi } from 'vitest'
import api from './axios'
import { problemApi } from './problemApi'

describe('problem catalog API', () => {
  it('serializes multiple category IDs as repeated query parameters', async () => {
    const spy = vi.spyOn(api, 'get').mockResolvedValue({ data: { data: { content: [] } } })
    await problemApi.browse({ categoryIds: ['2', '3', '4'], page: 0 })
    const [url, config] = spy.mock.calls[0]
    const query = new URL(api.getUri({ url, ...config }), 'http://localhost').searchParams
    expect(query.getAll('categoryIds')).toEqual(['2', '3', '4'])
    expect(query.has('categoryIds[]')).toBe(false)
    spy.mockRestore()
  })
})

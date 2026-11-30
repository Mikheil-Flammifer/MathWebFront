import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from './worker.js'

afterEach(() => vi.unstubAllGlobals())

describe('Cloudflare proxy', () => {
  it('forwards login requests and preserves upstream cookies', async () => {
    const response = new Response('ok', { headers: { 'set-cookie': 'access_token=test; Path=/; Secure; HttpOnly; SameSite=Lax' } })
    const fetchMock = vi.fn().mockResolvedValue(response)
    vi.stubGlobal('fetch', fetchMock)
    const request = new Request('https://mathable.mikheilsimo.workers.dev/api/auth/login?source=web', {
      method: 'POST', headers: { 'content-type': 'application/json', cookie: 'existing=value' }, body: '{"email":"test"}',
    })
    const result = await worker.fetch(request, { ASSETS: { fetch: vi.fn() } })
    const [forwarded] = fetchMock.mock.calls[0]
    expect(forwarded.url).toBe('https://mathable-49v6.onrender.com/api/auth/login?source=web')
    expect(forwarded.method).toBe('POST')
    expect(forwarded.headers.get('cookie')).toBe('existing=value')
    expect(await forwarded.text()).toBe('{"email":"test"}')
    expect(forwarded.redirect).toBe('manual')
    expect(result).toBe(response)
    expect(result.headers.get('set-cookie')).toContain('SameSite=Lax')
  })

  it('forwards media requests including byte ranges', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 206 }))
    vi.stubGlobal('fetch', fetchMock)
    await worker.fetch(new Request('https://mathable.mikheilsimo.workers.dev/uploads/images/a.png', { headers: { range: 'bytes=0-100' } }), {})
    expect(fetchMock.mock.calls[0][0].url).toBe('https://mathable-49v6.onrender.com/uploads/images/a.png')
    expect(fetchMock.mock.calls[0][0].headers.get('range')).toBe('bytes=0-100')
  })

  it('serves application routes from the assets binding', async () => {
    const request = new Request('https://mathable.mikheilsimo.workers.dev/home')
    const assets = { fetch: vi.fn().mockResolvedValue(new Response('app')) }
    expect(await (await worker.fetch(request, { ASSETS: assets })).text()).toBe('app')
    expect(assets.fetch).toHaveBeenCalledWith(request)
  })
})

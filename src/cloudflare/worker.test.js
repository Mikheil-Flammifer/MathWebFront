import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from './worker.js'

const secret = 'a'.repeat(64)
const env = { WORKER_ORIGIN_SECRET: secret, ASSETS: { fetch: vi.fn() } }

afterEach(() => vi.unstubAllGlobals())

describe('Cloudflare proxy', () => {
  it('forwards login requests and preserves upstream cookies', async () => {
    const response = new Response('ok', { headers: { 'set-cookie': 'access_token=test; Path=/; Secure; HttpOnly; SameSite=Lax' } })
    const fetchMock = vi.fn().mockResolvedValue(response)
    vi.stubGlobal('fetch', fetchMock)
    const request = new Request('https://mathable.mikheilsimo.workers.dev/api/auth/login?source=web', {
      method: 'POST', headers: { 'content-type': 'application/json', cookie: 'existing=value', 'CF-Connecting-IP': '198.51.100.1', 'X-Mathable-Client-IP': '203.0.113.1', 'X-Mathable-Origin-Secret': 'fake', 'Forwarded': 'for=203.0.113.1', 'X-Forwarded-For': '203.0.113.1' }, body: '{"email":"test"}',
    })
    const result = await worker.fetch(request, env)
    const [forwarded] = fetchMock.mock.calls[0]
    expect(forwarded.url).toBe('https://mathable-49v6.onrender.com/api/auth/login?source=web')
    expect(forwarded.method).toBe('POST')
    expect(forwarded.headers.get('cookie')).toBe('existing=value')
    expect(forwarded.headers.get('X-Mathable-Client-IP')).toBe('198.51.100.1')
    expect(forwarded.headers.get('X-Mathable-Origin-Secret')).toBe(secret)
    expect(forwarded.headers.has('Forwarded')).toBe(false)
    expect(forwarded.headers.has('X-Forwarded-For')).toBe(false)
    expect(await forwarded.text()).toBe('{"email":"test"}')
    expect(forwarded.redirect).toBe('manual')
    expect(result).toBe(response)
    expect(result.headers.get('set-cookie')).toContain('SameSite=Lax')
  })

  it('forwards media requests including byte ranges', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 206 }))
    vi.stubGlobal('fetch', fetchMock)
    await worker.fetch(new Request('https://mathable.mikheilsimo.workers.dev/uploads/images/a.png', { headers: { range: 'bytes=0-100', 'CF-Connecting-IP': '198.51.100.1' } }), env)
    expect(fetchMock.mock.calls[0][0].url).toBe('https://mathable-49v6.onrender.com/uploads/images/a.png')
    expect(fetchMock.mock.calls[0][0].headers.get('range')).toBe('bytes=0-100')
  })

  it('fails closed if the secret or visitor address is missing', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const request = new Request('https://mathable.mikheilsimo.workers.dev/api/plans')
    expect((await worker.fetch(request, env)).status).toBe(503)
    expect((await worker.fetch(new Request(request, { headers: { 'CF-Connecting-IP': '198.51.100.1' } }), {})).status).toBe(503)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('serves application routes from the assets binding', async () => {
    const request = new Request('https://mathable.mikheilsimo.workers.dev/home')
    const assets = { fetch: vi.fn().mockResolvedValue(new Response('app')) }
    expect(await (await worker.fetch(request, { ASSETS: assets })).text()).toBe('app')
    expect(assets.fetch).toHaveBeenCalledWith(request)
  })
})

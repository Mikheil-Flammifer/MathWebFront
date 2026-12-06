const BACKEND_ORIGIN = 'https://mathable-49v6.onrender.com'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) {
      const clientIp = request.headers.get('CF-Connecting-IP')
      if (!env.WORKER_ORIGIN_SECRET || !clientIp) {
        return new Response('Service unavailable', { status: 503 })
      }
      const target = new URL(url.pathname + url.search, BACKEND_ORIGIN)
      const headers = new Headers(request.headers)
      // Only the Worker can set the identity and authentication headers.
      for (const name of ['Forwarded', 'X-Forwarded-For', 'X-Forwarded-Host', 'X-Forwarded-Port', 'X-Forwarded-Proto', 'X-Forwarded-Prefix', 'X-Forwarded-Ssl', 'X-Real-IP', 'CF-Connecting-IP', 'X-Mathable-Origin-Secret', 'X-Mathable-Client-IP']) headers.delete(name)
      headers.set('X-Mathable-Origin-Secret', env.WORKER_ORIGIN_SECRET)
      headers.set('X-Mathable-Client-IP', clientIp)
      // Forward the original method, cookies, and streaming body.
      // Return the upstream response directly to preserve Set-Cookie and Range responses.
      const upstreamRequest = new Request(target, {
        method: request.method,
        headers,
        body: request.body,
        redirect: 'manual',
        duplex: 'half',
      })
      return fetch(upstreamRequest)
    }
    return env.ASSETS.fetch(request)
  },
}

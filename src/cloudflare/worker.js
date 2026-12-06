const BACKEND_ORIGIN = 'https://mathable-49v6.onrender.com'

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) {
      if (url.pathname === '/api/plans') {
        console.log('worker-origin-diagnostic', {
          secretConfigured: Boolean(env.WORKER_ORIGIN_SECRET),
          visitorIpAvailable: Boolean(request.headers.get('CF-Connecting-IP')),
        })
      }
      const target = new URL(url.pathname + url.search, BACKEND_ORIGIN)
      // Forward the original method, headers, cookies, and streaming body.
      // Return the upstream response directly to preserve Set-Cookie and Range responses.
      const upstreamRequest = new Request(target, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        redirect: 'manual',
        duplex: 'half',
      })
      return fetch(upstreamRequest)
    }
    return env.ASSETS.fetch(request)
  },
}

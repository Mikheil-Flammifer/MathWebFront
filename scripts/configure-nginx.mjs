import { readFileSync, writeFileSync } from 'node:fs'

const value = process.env.VITE_API_BASE_URL
let url
try { url = new URL(value) } catch { throw new Error('VITE_API_BASE_URL must be an HTTPS origin') }
if (url.protocol !== 'https:' || url.origin !== value || url.username || url.password) {
  throw new Error('VITE_API_BASE_URL must be an HTTPS origin without a path or trailing slash')
}
const path = 'nginx/security-headers.conf'
writeFileSync(path, readFileSync(path, 'utf8').replace('__API_ORIGIN__', url.origin))

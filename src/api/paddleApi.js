import api from './axios'

// Creates the server-side order before a Paddle checkout is opened. The
// authenticated user comes from the secure session cookie, never the browser.
export async function createPaddleCheckout(planCode) {
  const res = await api.post('/api/paddle/checkout', { planCode })
  return res.data.data
}
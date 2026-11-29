
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from './axios'
import { createPaddleCheckout } from './paddleApi'

vi.mock('./axios', () => ({
  default: { post: vi.fn() },
}))

describe('createPaddleCheckout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates a server-side checkout for the selected plan', async () => {
    const checkout = { transactionId: 'txn_123' }
    api.post.mockResolvedValue({ data: { data: checkout } })

    await expect(createPaddleCheckout('MONTHLY')).resolves.toEqual(checkout)

    expect(api.post).toHaveBeenCalledWith('/api/paddle/checkout', {
      planCode: 'MONTHLY',
    })
  })
})
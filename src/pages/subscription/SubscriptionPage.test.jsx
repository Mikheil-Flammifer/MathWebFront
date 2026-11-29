import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import SubscriptionPage from './SubscriptionPage'
import { createPaddleCheckout } from '../../api/paddleApi'
import { getPaddle, onPaddleEvent } from '../../utils/paddle'

const {
  queryClient,
  updateUser,
  fetchPlans,
  fetchMySubscription,
} = vi.hoisted(() => ({
  queryClient: {
    setQueryData: vi.fn(),
    invalidateQueries: vi.fn(),
  },
  updateUser: vi.fn(),
  fetchPlans: vi.fn(),
  fetchMySubscription: vi.fn(),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: ({ queryKey }) => {
    if (queryKey[0] === 'plans') {
      return {
        data: [{
          code: 'MONTHLY',
          name: 'Monthly access',
          durationDays: 30,
          priceCents: 199,
          currency: 'USD',
        }],
        isLoading: false,
        isError: false,
        isFetching: false,
        refetch: vi.fn(),
      }
    }

    return { data: { isActive: false } }
  },
  useQueryClient: () => queryClient,
}))

vi.mock('../../api/plansApi', () => ({ fetchPlans }))
vi.mock('../../api/subscriptionApi', () => ({ fetchMySubscription }))
vi.mock('../../api/paddleApi', () => ({ createPaddleCheckout: vi.fn() }))
vi.mock('../../utils/paddle', () => ({
  getPaddle: vi.fn(),
  onPaddleEvent: vi.fn(),
}))
vi.mock('../../store/authStore', () => ({
  default: (selector) => selector({
    isAuthenticated: true,
    user: { id: 7 },
    updateUser,
  }),
}))

describe('SubscriptionPage checkout', () => {
  const openCheckout = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()

    getPaddle.mockResolvedValue({
      Checkout: { open: openCheckout, close: vi.fn() },
    })

    onPaddleEvent.mockReturnValue(vi.fn())
    createPaddleCheckout.mockResolvedValue({
      transactionId: 'txn_server_created',
    })
  })

  it('creates the checkout on the backend before opening its Paddle transaction', async () => {
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <SubscriptionPage />
      </MemoryRouter>
    )

    await user.click(screen.getByRole('button', { name: 'Buy' }))

    await waitFor(() => {
      expect(createPaddleCheckout).toHaveBeenCalledWith('MONTHLY')

      expect(openCheckout).toHaveBeenCalledWith({
        transactionId: 'txn_server_created',
      })
    })
  })
})
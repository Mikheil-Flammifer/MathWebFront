import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import useAuthStore from '../../store/authStore'
import { userApi } from '../../api/userApi'
import { progressApi } from '../../api/progressApi'
import ProfilePage from './ProfilePage'

vi.mock('../../api/userApi', () => ({ userApi: { getStats: vi.fn(), updateMe: vi.fn(), changePassword: vi.fn() } }))
vi.mock('../../api/progressApi', () => ({ progressApi: { getTopics: vi.fn(), getStreak: vi.fn() } }))
vi.mock('../../components/profile/AvatarUpload', () => ({ default: () => <span>Avatar upload</span> }))
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))

const student = { id: 2, firstName: 'Ada', lastName: 'Lovelace', email: 'ada@example.com', role: 'STUDENT', emailVerified: true, hasActiveSubscription: false }
function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter><ProfilePage /></MemoryRouter></QueryClientProvider>)
}
function stats(value) { return { data: { data: value } } }

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: student, isAuthenticated: true })
  userApi.getStats.mockResolvedValue(stats({ questsCompleted: 3, totalXpEarned: 140 }))
  progressApi.getTopics.mockResolvedValue([{ categoryId: 7, name: 'Algebra', totalProblems: 10, solved: 4, percent: 40 }])
  progressApi.getStreak.mockResolvedValue({ currentStreak: 5 })
})

describe('profile', () => {
  it('shows account details without learning metrics or requesting them', () => {
    show()
    expect(screen.getByRole('heading', { name: 'Ada Lovelace' })).toBeInTheDocument()
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    expect(screen.getByText('Verified')).toBeInTheDocument()
    expect(screen.getByText('No active pass')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Account details' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'View access' })).toHaveAttribute('href', '/subscribe')
    expect(screen.queryByText('XP earned')).not.toBeInTheDocument()
    expect(screen.queryByText('Your topics')).not.toBeInTheDocument()
    expect(userApi.getStats).not.toHaveBeenCalled()
    expect(progressApi.getTopics).not.toHaveBeenCalled()
    expect(progressApi.getStreak).not.toHaveBeenCalled()
  })

  it('shows administrator access without asking for a pass', () => {
    useAuthStore.setState({ user: { ...student, role: 'ADMIN' }, isAuthenticated: true })
    show()
    expect(screen.getByText('Administrator access')).toBeInTheDocument()
    expect(screen.queryByText('No active pass')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'View access' })).not.toBeInTheDocument()
  })

  it('preserves name and password editing', async () => {
    userApi.updateMe.mockResolvedValue({ data: { data: { firstName: 'Augusta', lastName: 'Lovelace' } } })
    userApi.changePassword.mockResolvedValue({})
    const user = userEvent.setup()
    show()
    await user.click(within(screen.getByRole('navigation', { name: 'Profile sections' })).getByRole('button', { name: 'Edit profile' }))
    await user.clear(screen.getByLabelText('First name'))
    await user.type(screen.getByLabelText('First name'), 'Augusta')
    await user.click(screen.getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(userApi.updateMe).toHaveBeenCalledWith({ firstName: 'Augusta', lastName: 'Lovelace' }))
    expect(await screen.findByRole('heading', { name: 'Augusta Lovelace' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Security' }))
    await user.type(screen.getByLabelText('Current password'), 'oldpassword')
    await user.type(screen.getByLabelText('New password'), 'newpassword')
    await user.type(screen.getByLabelText('Confirm new password'), 'newpassword')
    await user.click(screen.getByRole('button', { name: 'Update password' }))
    await waitFor(() => expect(userApi.changePassword).toHaveBeenCalledWith({ currentPassword: 'oldpassword', newPassword: 'newpassword' }))
  })

})

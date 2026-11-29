import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import useAuthStore from '../../store/authStore'
import { homeworkApi } from '../../api/homeworkApi'
import { adminUserApi } from '../../api/adminUserApi'
import HomeworkPage from './HomeworkPage'

vi.mock('../../api/homeworkApi', () => ({ homeworkApi: { list: vi.fn(), connections: vi.fn(), invite: vi.fn(), accept: vi.fn(), removeConnection: vi.fn() } }))
vi.mock('../../api/adminUserApi', () => ({ adminUserApi: { list: vi.fn() } }))

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}><MemoryRouter><HomeworkPage /></MemoryRouter></QueryClientProvider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  homeworkApi.list.mockResolvedValue({ content: [], totalPages: 0, last: true })
  homeworkApi.connections.mockResolvedValue({ content: [], totalPages: 0, last: true })
})

describe('admin student invitations', () => {
  it('updates five suggestions while typing and invites a verified student', async () => {
    useAuthStore.setState({ user: { id: 1, role: 'ADMIN' }, isAuthenticated: true })
    adminUserApi.list.mockImplementation(async ({ keyword }) => ({ content: keyword === 'M' ? [
      { id: 15, firstName: 'Mia', lastName: 'Smith', email: 'mia@example.com', emailVerified: true },
      { id: 16, firstName: 'Mark', lastName: 'Jones', email: 'mark@example.com', emailVerified: false },
    ] : [{ id: 15, firstName: 'Mia', lastName: 'Smith', email: 'mia@example.com', emailVerified: true }], totalPages: 1, last: true }))
    homeworkApi.invite.mockResolvedValue({})
    const user = userEvent.setup()
    show()
    expect(adminUserApi.list).not.toHaveBeenCalled()
    const search = screen.getByLabelText('Find a student by name or email')
    await user.type(search, 'M')
    expect(await screen.findByText('mark@example.com')).toBeInTheDocument()
    expect(adminUserApi.list).toHaveBeenCalledWith({ keyword: 'M', page: 0, size: 5, role: 'STUDENT', active: 'true' })
    expect(screen.getByRole('button', { name: 'Invite Mark Jones' })).toBeDisabled()
    await user.type(search, 'i')
    expect(screen.queryByText('mark@example.com')).not.toBeInTheDocument()
    await waitFor(() => expect(adminUserApi.list).toHaveBeenLastCalledWith({ keyword: 'Mi', page: 0, size: 5, role: 'STUDENT', active: 'true' }))
    expect(await screen.findByText('mia@example.com')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Invite Mia Smith' }))
    await waitFor(() => expect(homeworkApi.invite).toHaveBeenCalledWith(15))
    expect(await screen.findByText('Invitation sent')).toBeInTheDocument()
  })

  it('does not give teachers access to the administrator directory', async () => {
    useAuthStore.setState({ user: { id: 3, role: 'TEACHER' }, isAuthenticated: true })
    show()
    expect(screen.getByLabelText('Invite a student by their ID')).toBeInTheDocument()
    expect(screen.queryByLabelText('Find a student by name or email')).not.toBeInTheDocument()
    expect(adminUserApi.list).not.toHaveBeenCalled()
  })
})

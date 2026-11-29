import { expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { homeworkApi } from '../../api/homeworkApi'
import { questApi } from '../../api/questApi'
import { problemApi } from '../../api/problemApi'
import useAuthStore from '../../store/authStore'
import HomeworkCreatePage from './HomeworkCreatePage'

vi.mock('../../api/homeworkApi', () => ({ homeworkApi: { connections: vi.fn(), create: vi.fn() } }))
vi.mock('../../api/questApi', () => ({ questApi: { getAdminList: vi.fn() } }))
vi.mock('../../api/problemApi', () => ({ problemApi: { getByQuest: vi.fn() } }))

it('assigns selected quest problems to an accepted student', async () => {
  const user = userEvent.setup()
  useAuthStore.setState({ user: { id: 1, role: 'TEACHER' }, isAuthenticated: true })
  homeworkApi.connections.mockResolvedValue({ content: [{ id: 3, studentId: 2, studentName: 'Student', accepted: true }], last: true })
  questApi.getAdminList.mockResolvedValue([{ id: 9, title: 'Algebra', published: true }])
  problemApi.getByQuest.mockResolvedValue({ data: { data: [{ id: 7, questionText: 'Half?' }] } })
  homeworkApi.create.mockResolvedValue({ summary: { id: 5 } })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/homework/new']}><Routes><Route path="/homework/new" element={<HomeworkCreatePage />} /><Route path="/homework/:id" element={<p>Assignment created</p>} /></Routes></MemoryRouter></QueryClientProvider>)
  await screen.findByRole('option', { name: 'Student (#2)' })
  await user.selectOptions(screen.getByLabelText('Student'), '2')
  await user.type(screen.getByLabelText('Title'), 'Practice')
  await screen.findByRole('option', { name: 'Algebra' })
  await user.selectOptions(screen.getByLabelText('Browse problems'), '9')
  await user.click(await screen.findByRole('checkbox'))
  await user.click(screen.getByRole('button', { name: 'Assign homework' }))
  await waitFor(() => expect(homeworkApi.create).toHaveBeenCalledWith({ studentId: 2, title: 'Practice', instructions: null, dueAt: null, problemIds: [7] }))
  expect(await screen.findByText('Assignment created')).toBeInTheDocument()
})

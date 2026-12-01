import { expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { homeworkApi } from '../../api/homeworkApi'
import HomeworkBank from './HomeworkBank'

vi.mock('../../api/homeworkApi', () => ({ homeworkApi: { listTemplates: vi.fn(), getTemplate: vi.fn(), connections: vi.fn(), assignTemplate: vi.fn() } }))

it('groups mixed homework and assigns a saved template to an accepted student', async () => {
  const user = userEvent.setup()
  homeworkApi.listTemplates.mockResolvedValue([
    { id: 1, title: 'Different topics', questionCount: 2, categoryId: null },
    { id: 2, title: 'Algebra review', questionCount: 3, categoryId: 1, categoryName: 'Algebra', mixedSubcategories: true },
  ])
  homeworkApi.connections.mockResolvedValue({ content: [{ id: 4, studentId: 9, studentName: 'Student', accepted: true }], last: true })
  homeworkApi.assignTemplate.mockResolvedValue(15)
  homeworkApi.getTemplate.mockResolvedValue({ summary: {}, questions: [{ problemId: 1, questionText: 'Find x', type: 'OPEN_ANSWER', correctAnswer: '2' }] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/homework']}><Routes><Route path="/homework" element={<HomeworkBank userId={7} />} /><Route path="/homework/:id" element={<p>Assignment opened</p>} /></Routes></MemoryRouter></QueryClientProvider>)
  expect(await screen.findByRole('heading', { name: 'Mixed categories' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Mixed subcategories' })).toBeInTheDocument()
  await user.selectOptions(screen.getByLabelText('Category'), 'Algebra')
  expect(screen.queryByText('Different topics')).not.toBeInTheDocument()
  await user.selectOptions(screen.getByLabelText('Subcategory'), 'Mixed subcategories')
  const row = screen.getByText('Algebra review').parentElement.parentElement
  await user.click(within(row).getByRole('button', { name: 'Assign' }))
  expect(await screen.findByText('Find x')).toBeInTheDocument()
  await user.selectOptions(await screen.findByLabelText('Connected student'), '9')
  await user.click(screen.getByRole('button', { name: 'Assign homework' }))
  await waitFor(() => expect(homeworkApi.assignTemplate).toHaveBeenCalledWith(2, { studentId: 9, dueAt: null }))
  expect(await screen.findByText('Assignment opened')).toBeInTheDocument()
})

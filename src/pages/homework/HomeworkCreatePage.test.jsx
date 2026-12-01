import { expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { homeworkApi } from '../../api/homeworkApi'
import api from '../../api/axios'
import HomeworkCreatePage from './HomeworkCreatePage'

vi.mock('../../api/homeworkApi', () => ({ homeworkApi: { saveTemplate: vi.fn() } }))
vi.mock('../../api/axios', () => ({ default: { get: vi.fn() } }))

it('saves newly written questions to the homework bank without assigning a student', async () => {
  const user = userEvent.setup()
  api.get.mockResolvedValue({ data: { data: [{ id: 1, name: 'Algebra', children: [{ id: 2, name: 'Fractions' }] }] } })
  homeworkApi.saveTemplate.mockResolvedValue({ id: 5 })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/homework/new']}><Routes><Route path="/homework/new" element={<HomeworkCreatePage />} /><Route path="/homework" element={<p>Bank</p>} /></Routes></MemoryRouter></QueryClientProvider>)
  await user.type(screen.getByLabelText('Title'), 'Practice')
  await user.type(screen.getByLabelText('Question'), 'What is half of 1?')
  await user.type(screen.getByLabelText(/Correct answer/), '1/2')
  await user.selectOptions(await screen.findByLabelText('Main category'), '1')
  await user.click(screen.getByLabelText('Fractions'))
  await user.click(screen.getByRole('button', { name: 'Save homework' }))
  await waitFor(() => expect(homeworkApi.saveTemplate.mock.calls[0][0]).toEqual(expect.objectContaining({ title: 'Practice', questions: [expect.objectContaining({ questionText: 'What is half of 1?', categoryIds: [1, 2], correctAnswer: '1/2', options: [] })] })))
  expect(await screen.findByText('Bank')).toBeInTheDocument()
})

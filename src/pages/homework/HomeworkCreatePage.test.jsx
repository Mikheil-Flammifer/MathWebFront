import { expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { homeworkApi } from '../../api/homeworkApi'
import { problemApi } from '../../api/problemApi'
import HomeworkCreatePage from './HomeworkCreatePage'

vi.mock('../../api/homeworkApi', () => ({ homeworkApi: { saveLinkedTemplate: vi.fn() } }))
vi.mock('../../api/problemApi', () => ({ problemApi: { browse: vi.fn() } }))
vi.mock('../../hooks/useCategories', () => ({ default: () => ({ data: [] }) }))

it('saves selected problems with individual scores', async () => {
  const user = userEvent.setup()
  problemApi.browse.mockResolvedValue({ content: [{ id: 7, questionText: 'Half?', difficultyLevel: 'LEVEL_1_BEGINNER', staffOnly: true }], last: true })
  homeworkApi.saveLinkedTemplate.mockResolvedValue({ id: 1 })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/homework/new']}><Routes><Route path="/homework/new" element={<HomeworkCreatePage />} /><Route path="/homework" element={<p>Bank</p>} /></Routes></MemoryRouter></QueryClientProvider>)
  await user.type(screen.getByLabelText('Title'), 'Practice')
  await user.click(await screen.findByRole('checkbox'))
  await user.clear(screen.getByLabelText('Points for problem 7'))
  await user.type(screen.getByLabelText('Points for problem 7'), '5')
  await user.click(screen.getByRole('button', { name: 'Save homework' }))
  await waitFor(() => expect(homeworkApi.saveLinkedTemplate.mock.calls[0][0]).toEqual({ title: 'Practice', instructions: null, problems: [{ problemId: 7, points: 5 }] }))
  expect(await screen.findByText('Bank')).toBeInTheDocument()
})

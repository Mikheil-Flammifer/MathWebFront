import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ProblemCatalogPage from './ProblemCatalogPage'
import { problemApi } from '../../api/problemApi'

vi.mock('../../hooks/useCategories', () => ({ default: () => ({ data: [{ id: 1, name: 'Algebra', children: [{ id: 2, name: 'Equations' }] }] }) }))
vi.mock('../../api/problemApi', () => ({ problemApi: { browse: vi.fn(async () => ({
  totalElements: 2, totalPages: 1, last: true, content: [
    { id: 3, questionText: 'Find x', difficultyLevel: 'LEVEL_1_BEGINNER', categories: [{ id: 2, name: 'Equations' }], locked: false },
    { id: 4, questId: 9, difficultyLevel: 'LEVEL_2_ELEMENTARY', categories: [], locked: true },
  ],
})) } }))
vi.mock('../../store/authStore', () => ({ default: (selector) => selector({ user: { id: 12, role: 'TEACHER' } }) }))
vi.mock('../../components/MathText', () => ({ default: ({ text }) => <span>{text}</span> }))

describe('problem catalog', () => {
  it('shows problems, keeps locked questions unavailable, and sends filters to the API', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><MemoryRouter><ProblemCatalogPage /></MemoryRouter></QueryClientProvider>)
    expect(await screen.findByText('Find x')).toBeInTheDocument()
    expect(screen.getByText(/unlock this problem/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /new problem/i })).toHaveAttribute('href', '/admin/problems/new')
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText('Category'), '2')
    await user.selectOptions(screen.getByLabelText('Difficulty'), 'LEVEL_2_ELEMENTARY')
    await user.selectOptions(screen.getByLabelText('Sort by'), 'category')
    await waitFor(() => expect(problemApi.browse).toHaveBeenLastCalledWith(expect.objectContaining({
      categoryId: '2', difficulty: 'LEVEL_2_ELEMENTARY', sortBy: 'category', page: 0,
    })))
  })
})

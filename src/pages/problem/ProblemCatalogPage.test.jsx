import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ProblemCatalogPage from './ProblemCatalogPage'
import { problemApi } from '../../api/problemApi'

vi.mock('../../hooks/useCategories', () => ({ default: () => ({ data: [
  { id: 1, name: 'Algebra', children: [{ id: 2, name: 'Equations' }, { id: 3, name: 'Functions' }, { id: 4, name: 'Polynomials' }] },
  { id: 5, name: 'Geometry', children: [] },
] }) }))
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
    await user.click(screen.getByRole('button', { name: /filter problem/i }))
    await user.selectOptions(screen.getByLabelText('Main category'), '1')
    await user.click(screen.getByLabelText('Equations'))
    await user.click(screen.getByLabelText('Functions'))
    await user.click(screen.getByLabelText('Polynomials'))
    await user.selectOptions(screen.getByLabelText('Difficulty'), 'LEVEL_2_ELEMENTARY')
    await user.selectOptions(screen.getByLabelText('Answer type'), 'NUMERIC')
    await user.selectOptions(screen.getByLabelText('Problem source'), 'standalone')
    await user.selectOptions(screen.getByLabelText('Your progress'), 'unfinished')
    await user.selectOptions(screen.getByLabelText('Sort by'), 'created-desc')
    await waitFor(() => expect(problemApi.browse).toHaveBeenLastCalledWith(expect.objectContaining({
      categoryIds: ['1', '2', '3', '4'], difficulty: 'LEVEL_2_ELEMENTARY', problemType: 'NUMERIC',
      source: 'standalone', progress: 'unfinished', sortBy: 'created', descending: true, page: 0,
    })))
    await user.click(screen.getByRole('button', { name: /filter problem/i }))
    expect(screen.getByRole('button', { name: /filter problem/i })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('5 active')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /filter problem/i }))
    expect(screen.getByLabelText('Answer type')).toHaveValue('NUMERIC')
    await user.click(screen.getByRole('button', { name: /Clear filters/ }))
    await waitFor(() => expect(problemApi.browse).toHaveBeenLastCalledWith(expect.objectContaining({
      source: 'all', progress: 'all', sortBy: 'created', page: 0,
    })))
    expect(screen.getByLabelText('Main category')).toHaveValue('')
  })

  it('preserves an old category link and lets the user add and remove selections', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/problems?categoryId=2&page=1']}><ProblemCatalogPage /></MemoryRouter></QueryClientProvider>)
    await waitFor(() => expect(problemApi.browse).toHaveBeenLastCalledWith(expect.objectContaining({ categoryIds: ['2'], page: 1 })))
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /filter problem/i }))
    expect(screen.getByLabelText('Equations')).toBeChecked()
    await user.selectOptions(screen.getByLabelText('Main category'), '5')
    await waitFor(() => expect(problemApi.browse).toHaveBeenLastCalledWith(expect.objectContaining({ categoryIds: ['5'] })))
  })
})

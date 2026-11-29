import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { progressApi } from '../../api/progressApi'
import { userApi } from '../../api/userApi'
import useAuthStore from '../../store/authStore'
import ProgressPage from './ProgressPage'

vi.mock('../../api/progressApi', () => ({ progressApi: { getTopics: vi.fn(), getStreak: vi.fn(), getMistakes: vi.fn() } }))
vi.mock('../../api/userApi', () => ({ userApi: { getStats: vi.fn() } }))

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><MemoryRouter><ProgressPage /></MemoryRouter></QueryClientProvider>)
}

const topics = [
  { categoryId: 1, name: 'Algebra', totalProblems: 10, solved: 8, firstTrySolved: 6, percent: 80, level: 'MASTERED', subtopics: [
    { categoryId: 11, name: 'Equations', totalProblems: 5, solved: 4, firstTrySolved: 3, percent: 80, level: 'MASTERED' },
    { categoryId: 12, name: 'Empty topic', totalProblems: 0, solved: 0, firstTrySolved: 0, percent: 0, level: 'NOT_STARTED' },
  ] },
  { categoryId: 2, name: 'Geometry', totalProblems: 10, solved: 2, firstTrySolved: 1, percent: 20, level: 'LEARNING', subtopics: [] },
  { categoryId: 3, name: 'No problems', totalProblems: 0, solved: 0, firstTrySolved: 0, percent: 0, level: 'NOT_STARTED', subtopics: [] },
]

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: { id: 17, role: 'STUDENT' }, isAuthenticated: true })
  progressApi.getStreak.mockResolvedValue({ currentStreak: 2, longestStreak: 4, totalActiveDays: 9, activeToday: true, streakAtRisk: false, last30Days: [] })
  userApi.getStats.mockResolvedValue({ data: { data: { totalXpEarned: 140 } } })
})

describe('progress dashboard', () => {
  it('summarizes categorized progress and filters, sorts and expands topics', async () => {
    progressApi.getTopics.mockResolvedValue(topics)
    const user = userEvent.setup()
    show()
    const overview = await screen.findByRole('region', { name: 'Your overview' })
    expect(await within(overview).findByText('10')).toBeInTheDocument()
    expect(within(overview).getByText('50%')).toBeInTheDocument()
    expect(within(overview).getByText('7')).toBeInTheDocument()
    expect(within(overview).getByText('1 / 2')).toBeInTheDocument()
    expect(await within(overview).findByText('140')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /practice problems/i })).toHaveAttribute('href', '/problems')
    expect(screen.getByRole('link', { name: /review your mistakes/i })).toHaveAttribute('href', '/progress/mistakes')
    await user.click(screen.getByRole('button', { name: 'Show subtopics (1)' }))
    expect(screen.getByText('Equations')).toBeInTheDocument()
    expect(screen.queryByText('Empty topic')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Learning' }))
    expect(screen.getByText('Geometry')).toBeInTheDocument()
    expect(screen.queryByText('Algebra')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'All topics' }))
    await user.selectOptions(screen.getByLabelText('Sort'), 'lowest')
    expect(screen.getAllByRole('heading', { level: 3 }).map((item) => item.textContent)).toEqual(['Geometry', 'Algebra'])
  })

  it('shows a helpful empty state without inventing data', async () => {
    progressApi.getTopics.mockResolvedValue([])
    show()
    expect(await screen.findByText('Your progress starts here')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse problems' })).toHaveAttribute('href', '/problems')
  })

  it('lets the user retry after a loading error', async () => {
    progressApi.getTopics.mockRejectedValueOnce(new Error('unavailable')).mockResolvedValue(topics)
    const user = userEvent.setup()
    show()
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load topic progress')
    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Algebra')).toBeInTheDocument()
  })

  it('loads fresh progress if the signed-in user changes', async () => {
    progressApi.getTopics.mockResolvedValueOnce(topics).mockResolvedValueOnce([])
    userApi.getStats.mockResolvedValueOnce({ data: { data: { totalXpEarned: 140 } } }).mockResolvedValueOnce({ data: { data: { totalXpEarned: 20 } } })
    show()
    expect(await screen.findByText('Algebra')).toBeInTheDocument()
    expect(await screen.findByText('140')).toBeInTheDocument()
    useAuthStore.setState({ user: { id: 18, role: 'STUDENT' } })
    await waitFor(() => expect(progressApi.getTopics).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('Your progress starts here')).toBeInTheDocument()
    expect(screen.queryByText('Algebra')).not.toBeInTheDocument()
    expect(await screen.findByText('20')).toBeInTheDocument()
    expect(screen.queryByText('140')).not.toBeInTheDocument()
  })

  it('offers an independent retry when XP cannot be loaded', async () => {
    progressApi.getTopics.mockResolvedValue(topics)
    userApi.getStats.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ data: { data: { totalXpEarned: 25 } } })
    const user = userEvent.setup()
    show()
    await user.click(await screen.findByRole('button', { name: 'Retry XP' }))
    expect(await screen.findByText('25')).toBeInTheDocument()
  })
})

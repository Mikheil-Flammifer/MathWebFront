import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import ProblemPage from './ProblemPage'
import { problemApi } from '../../api/problemApi'

vi.mock('../../api/axios', () => ({
  default: { defaults: { baseURL: '' } },
}))

vi.mock('../../api/problemApi', () => ({
  problemApi: {
    getById: vi.fn(),
    submit: vi.fn(),
    hint: vi.fn(),
    giveUp: vi.fn(),
  },
}))

vi.mock('../../store/authStore', () => ({
  default: (selector) => selector({ isAdminOrTeacher: () => false }),
}))

const baseProblem = {
  id: 1,
  questionText: 'What is 2+2?',
  problemType: 'OPEN_ANSWER',
  questId: 5,
  mainCategoryName: 'Algebra',
  categoryName: 'Equations',
  xpReward: 10,
  solved: false,
  answerRevealed: false,
  answerOptions: [],
  hints: [],
  hintCount: 0,
  attemptsUsed: 0,
  embedUrl: null,
}

function renderPage(initialEntry = '/problems/1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/problems/:id" element={<ProblemPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  )
}

describe('ProblemPage embed iframe', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads an allowed Desmos iframe only when requested', async () => {
    problemApi.getById.mockResolvedValue({
      ...baseProblem,
      embedUrl: 'https://www.desmos.com/calculator/abc123',
    })
    renderPage()

    const loadGraph = await screen.findByRole('button', { name: 'Load Desmos graph' })
    expect(screen.queryByTitle('Interactive graph')).not.toBeInTheDocument()
    await userEvent.click(loadGraph)
    const frame = screen.getByTitle('Interactive graph')
    expect(frame).toHaveAttribute('src', 'https://www.desmos.com/calculator/abc123')
    await userEvent.click(screen.getByRole('button', { name: 'Hide Desmos graph' }))
    expect(screen.queryByTitle('Interactive graph')).not.toBeInTheDocument()
  })

  it('loads an allowed GeoGebra iframe only when requested', async () => {
    problemApi.getById.mockResolvedValue({
      ...baseProblem,
      embedUrl: 'https://www.geogebra.org/calculator/xyz',
    })
    renderPage()

    const loadGraph = await screen.findByRole('button', { name: 'Load GeoGebra graph' })
    expect(screen.queryByTitle('Interactive graph')).not.toBeInTheDocument()
    await userEvent.click(loadGraph)
    expect(screen.getByTitle('Interactive graph')).toBeInTheDocument()
  })

  it.each([
    'https://evil.com/calculator/abc',
    'http://www.desmos.com/calculator/abc',
    'javascript:alert(1)',
    'https://desmos.com.evil.com/x',
  ])('does not render an iframe for %s', async (embedUrl) => {
    problemApi.getById.mockResolvedValue({ ...baseProblem, embedUrl })
    renderPage()

    await screen.findByText(/Attempt/)
    expect(screen.queryByTitle('Interactive graph')).toBeNull()
  })

  it('does not render an iframe when there is no embed link', async () => {
    problemApi.getById.mockResolvedValue(baseProblem)
    renderPage()

    await screen.findByText(/Attempt/)
    expect(screen.queryByTitle('Interactive graph')).toBeNull()
  })
})

it('shows all categories on a standalone problem', async () => {
  problemApi.getById.mockResolvedValue({ ...baseProblem, questId: null, categories: [{ id: 1, name: 'Algebra' }, { id: 2, name: 'Geometry' }] })
  renderPage()
  expect(await screen.findByText('Algebra · Geometry')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /back to problems/i })).toHaveAttribute('href', '/problems')
})

it('previews and submits a typed fractional exponent without shortcut buttons', async () => {
  problemApi.getById.mockResolvedValue({ ...baseProblem, problemType: 'EXPRESSION', questId: null })
  problemApi.submit.mockResolvedValue({ correct: true, attemptsUsed: 1 })
  const user = userEvent.setup()
  renderPage()
  const answer = await screen.findByRole('textbox', { name: 'Your answer' })
  expect(screen.queryByRole('button', { name: 'Insert power' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Insert fraction' })).not.toBeInTheDocument()
  await user.type(answer, 'x^(1/n)')

  expect(answer).toHaveValue('x^(1/n)')
  expect(screen.getByRole('group', { name: 'Expression preview' }).querySelector('msup mfrac')).not.toBeNull()
  await user.click(screen.getByRole('button', { name: 'Submit answer' }))
  await waitFor(() => expect(problemApi.submit).toHaveBeenCalledWith({ problemId: 1, openAnswer: 'x^(1/n)' }))
})

it('returns to the problem catalog with the chosen filters', async () => {
  problemApi.getById.mockResolvedValue(baseProblem)
  renderPage({ pathname: '/problems/1', state: { fromProblemCatalog: true, catalogSearch: 'categoryId=2&progress=unfinished&page=2' } })
  expect(await screen.findByRole('link', { name: /back to problems/i }))
    .toHaveAttribute('href', '/problems?categoryId=2&progress=unfinished&page=2')
})

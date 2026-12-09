import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ExamList, ExamRoom, Report, Progress } from './ExamsPage'
import { examApi } from '../../api/examApi'
import useAuthStore from '../../store/authStore'
vi.mock('../../api/examApi', () => ({ examApi: { finish: vi.fn(), answer: vi.fn(), heartbeat: vi.fn(), list: vi.fn(), templates: vi.fn() } }))
vi.mock('../../components/MathText', () => ({ default: ({ text }) => <span>{text}</span> }))
const topic = { name: 'algebra', level: 4, lower: 2, upper: 6, answered: 6, correct: 4, presented: 6, evidence: 'DEVELOPING', nextStep: 'Practice applications.' }
const report = { total: 6, answered: 6, correct: 4, percent: 66.67, domains: [topic], skills: [topic] }
const detail = { exam: { title: 'Diagnostic' }, serverNow: new Date().toISOString(), attempts: [{ id: 1, number: 1, status: 'ACTIVE', deadline: new Date(Date.now() + 300000).toISOString(), answers: [], questions: [{ id: 10, text: '2+2', domain: 'algebra', type: 'MULTIPLE_CHOICE', options: [{ id: 11, text: '4' }, { id: 12, text: '5' }] }] }] }
beforeEach(() => { vi.clearAllMocks(); Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: document.body }) })
describe('exam room', () => {
  it('shows loaded templates separately from assigned exams', async () => {
    useAuthStore.setState({ user: { role: 'TEACHER' } })
    examApi.list.mockResolvedValue({ content: [], last: true })
    examApi.templates.mockResolvedValue([{ code: 'foundation', title: 'Foundations: starting point', track: 'SCHOOL', questionCount: 12, durationMinutes: 55, poolSize: 15, domains: ['arithmetic', 'algebra', 'geometry'] }])
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><MemoryRouter><ExamList /></MemoryRouter></QueryClientProvider>)
    expect(await screen.findByText('No exams assigned yet')).toBeInTheDocument()
    expect(screen.queryByText('Page 1')).not.toBeInTheDocument()
    expect(examApi.templates).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('link', { name: 'Templates' }))
    expect(await screen.findByText('Foundations: starting point')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Assign to student' })).toHaveAttribute('href', '/exams/new?template=foundation')
    expect(screen.queryByText('No exams assigned yet')).not.toBeInTheDocument()
    useAuthStore.setState({ user: null })
  })
  it('shows available exams before completed ones and links to the results', async () => {
    useAuthStore.setState({ user: { role: 'STUDENT' } })
    const metadata = { track: 'SCHOOL', questionCount: 10, durationMinutes: 30 }
    examApi.list.mockResolvedValue({ content: [
      { ...metadata, id: 1, title: 'Completed diagnostic', status: 'COMPLETED' },
      { ...metadata, id: 2, title: 'Next diagnostic', status: 'READY' },
    ], last: true })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><MemoryRouter><ExamList /></MemoryRouter></QueryClientProvider>)

    expect((await screen.findAllByRole('heading', { level: 3 })).map(heading => heading.textContent))
      .toEqual(['Next diagnostic', 'Completed diagnostic'])
    expect(screen.getByRole('link', { name: 'View results: Completed diagnostic' })).toHaveAttribute('href', '/exams/1')
    expect(screen.queryByText('Page 1')).not.toBeInTheDocument()
    useAuthStore.setState({ user: null })
  })
  it('ends the exam on fullscreen exit', async () => {
    examApi.finish.mockResolvedValue({ attempts: [{ status: 'FULLSCREEN_EXIT' }] })
    const done = vi.fn(); render(<ExamRoom id="1" detail={detail} token="t" onFinish={done} />)
    Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: null })
    fireEvent(document, new Event('fullscreenchange'))
    await waitFor(() => expect(examApi.finish).toHaveBeenCalledWith('1', 'FULLSCREEN_EXIT', 1))
    await waitFor(() => expect(done).toHaveBeenCalledTimes(1))
  })
  it('saves answers without showing correctness', async () => {
    examApi.answer.mockResolvedValue(detail)
    render(<ExamRoom id="1" detail={detail} token="t" onFinish={vi.fn()} />)
    fireEvent.click(screen.getByRole('radio', { name: '4' }))
    await waitFor(() => expect(examApi.answer).toHaveBeenCalledWith('1', 10, { selectedOptionId: 11, text: null, token: 't' }))
    expect(screen.queryByText('Correct!')).not.toBeInTheDocument()
    examApi.finish.mockResolvedValue({})
  })
  it('shows uncertainty and excludes interrupted history from comparisons', () => {
    render(<MemoryRouter><Report attempt={{ number: 1, status: 'INTERRUPTED', finishedAt: new Date().toISOString(), report }} /><Progress history={[{ examId: 1, title: 'First', status: 'INTERRUPTED', finishedAt: new Date().toISOString(), report }]} /></MemoryRouter>)
    expect(screen.getByText(/Incomplete or interrupted assessment/)).toBeInTheDocument()
    expect(screen.getByText(/Complete two assessments/)).toBeInTheDocument()
    expect(screen.getByText(/90% interval/)).toBeInTheDocument()
  })
})

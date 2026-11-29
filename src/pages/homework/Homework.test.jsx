import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import useAuthStore from '../../store/authStore'
import { homeworkApi } from '../../api/homeworkApi'
import HomeworkPage from './HomeworkPage'
import HomeworkDetailPage from './HomeworkDetailPage'

vi.mock('../../api/homeworkApi', () => ({ homeworkApi: { list: vi.fn(), connections: vi.fn(), invite: vi.fn(), accept: vi.fn(), removeConnection: vi.fn(), get: vi.fn(), submit: vi.fn(), feedback: vi.fn() } }))

function show(path, element) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><Routes><Route path={path === '/homework' ? path : '/homework/:id'} element={element} /></Routes></MemoryRouter></QueryClientProvider>)
}

const summary = { id: 5, title: 'Fractions', teacherId: 1, teacherName: 'Teacher', studentId: 2, studentName: 'Student', questionCount: 2, submittedAt: null, dueAt: null }
const questions = [
  { problemId: 7, questionText: 'Half?', type: 'NUMERIC', options: [] },
  { problemId: 8, questionText: 'Choose', type: 'MULTIPLE_CHOICE', options: [{ id: 10, text: 'One' }, { id: 11, text: 'Two' }] },
]

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: { id: 2, role: 'STUDENT' }, isAuthenticated: true })
})

describe('homework', () => {
  it('lets a student accept a teacher invitation', async () => {
    const user = userEvent.setup()
    homeworkApi.list.mockResolvedValue({ content: [], totalPages: 0, last: true })
    homeworkApi.connections.mockResolvedValue({ content: [{ id: 4, teacherName: 'Teacher', accepted: false }], totalPages: 1, last: true })
    homeworkApi.accept.mockResolvedValue({})
    show('/homework', <HomeworkPage />)
    expect(await screen.findByText(/Your student ID:/)).toHaveTextContent('2')
    await user.click(await screen.findByRole('button', { name: 'Accept' }))
    await waitFor(() => expect(homeworkApi.accept).toHaveBeenCalledWith(4))
  })

  it('requires every answer and submits the backend answer shapes once', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    homeworkApi.get.mockResolvedValue({ summary, questions, results: null })
    homeworkApi.submit.mockResolvedValue({ summary: { ...summary, submittedAt: '2026-11-29T10:00:00Z', correctCount: 1 }, questions, results: [{ problemId: 7, text: '1/2', correct: true }, { problemId: 8, selectedOptionId: 11, correct: false }] })
    show('/homework/5', <HomeworkDetailPage />)
    await screen.findByText('Half?')
    expect(screen.getByRole('button', { name: 'Submit homework' })).toBeDisabled()
    await user.type(screen.getByLabelText(/Your answer/), '1/2')
    await user.click(screen.getByLabelText('Two'))
    await user.click(screen.getByRole('button', { name: 'Submit homework' }))
    await waitFor(() => expect(homeworkApi.submit).toHaveBeenCalledWith(5, [{ problemId: 7, selectedOptionId: null, text: '1/2' }, { problemId: 8, selectedOptionId: 11, text: null }]))
    expect(await screen.findByText(/Score: 1 \/ 2 correct/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Submit homework' })).not.toBeInTheDocument()
    vi.restoreAllMocks()
  })

  it('lets the assigning teacher save feedback on submitted work', async () => {
    const user = userEvent.setup()
    useAuthStore.setState({ user: { id: 1, role: 'TEACHER' } })
    const detail = { summary: { ...summary, submittedAt: '2026-11-29T10:00:00Z', correctCount: 1 }, questions, results: [{ problemId: 7, text: '1/2', correct: true }, { problemId: 8, selectedOptionId: 11, correct: false }] }
    homeworkApi.get.mockResolvedValue(detail)
    homeworkApi.feedback.mockResolvedValue({ ...detail, teacherFeedback: 'Good work' })
    show('/homework/5', <HomeworkDetailPage />)
    await user.type(await screen.findByLabelText('Share feedback with your student.'), 'Good work')
    await user.click(screen.getByRole('button', { name: 'Save feedback' }))
    await waitFor(() => expect(homeworkApi.feedback).toHaveBeenCalledWith(5, 'Good work'))
  })
})

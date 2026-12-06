import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router-dom'
import useAuthStore from '../../store/authStore'
import { videoApi } from '../../api/videoApi'
import { problemApi } from '../../api/problemApi'
import Topbar from './Topbar'

vi.mock('../../api/videoApi', () => ({ videoApi: { search: vi.fn() } }))
vi.mock('../../api/problemApi', () => ({ problemApi: { browse: vi.fn() } }))
vi.mock('../MathText', () => ({ default: ({ text }) => <span>{text}</span> }))
vi.mock('../notification/NotificationBell', () => ({ default: () => null }))
vi.mock('./UserMenu', () => ({ default: () => null }))

function Location() {
  const location = useLocation()
  return <span data-testid="location">{location.pathname + location.search}</span>
}

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={['/home']}><Topbar /><Location /></MemoryRouter></QueryClientProvider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  useAuthStore.setState({ user: { id: 1, role: 'STUDENT' }, isAuthenticated: true })
  problemApi.browse.mockResolvedValue({ content: [], last: true })
})

describe('lesson suggestions', () => {
  it('shows matching problems as the user types', async () => {
    problemApi.browse.mockResolvedValue({ content: [{ id: 21, questionText: 'Find the fraction' }], last: true })
    const user = userEvent.setup()
    show()
    const input = screen.getByLabelText('Search videos and problems')
    await user.click(input)
    await user.click(screen.getByRole('button', { name: 'Problems' }))
    await user.type(input, 'fraction')
    const link = await screen.findByRole('link', { name: /Find the fraction/ })
    expect(problemApi.browse).toHaveBeenCalledWith({ keyword: 'fraction', page: 0, size: 5 })
    expect(link).toHaveAttribute('href', '/problems/21')
    await user.click(link)
    expect(screen.getByTestId('location')).toHaveTextContent('/problems/21')
    expect(screen.queryByRole('button', { name: 'Videos' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Problems' })).not.toBeInTheDocument()
  })
  it('searches the problem catalog after choosing problems', async () => {
    const user = userEvent.setup()
    show()
    const input = screen.getByLabelText('Search videos and problems')
    await user.click(input)
    await user.click(screen.getByRole('button', { name: 'Problems' }))
    expect(screen.getByRole('button', { name: 'Remove problems filter' })).toBeInTheDocument()
    await user.type(input, 'fractions')
    await user.click(screen.getByRole('button', { name: 'Submit search' }))
    expect(screen.getByTestId('location')).toHaveTextContent('/problems?q=fractions')
    expect(videoApi.search).not.toHaveBeenCalled()
  })

  it('removes the selected filter as a single unit', async () => {
    const user = userEvent.setup()
    show()
    const input = screen.getByLabelText('Search videos and problems')
    await user.click(input)
    await user.click(screen.getByRole('button', { name: 'Videos' }))
    expect(screen.getByText('Videos')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Remove videos filter' }))
    expect(screen.queryByRole('button', { name: 'Remove videos filter' })).not.toBeInTheDocument()
    expect(input).toHaveValue('')
  })

  it('submits problem search from the mobile button', async () => {
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.click(screen.getByRole('button', { name: 'Problems' }))
    await user.type(screen.getByLabelText('Search videos and problems on mobile'), 'algebra')
    const submitButtons = screen.getAllByRole('button', { name: 'Submit search' })
    await user.click(submitButtons[submitButtons.length - 1])
    expect(screen.getByTestId('location')).toHaveTextContent('/problems?q=algebra')
  })
  it('closes mobile search after opening a problem suggestion', async () => {
    problemApi.browse.mockResolvedValue({ content: [{ id: 21, questionText: 'Find the fraction' }], last: true })
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.click(screen.getByRole('button', { name: 'Problems' }))
    await user.type(screen.getByLabelText('Search videos and problems on mobile'), 'fraction')
    await user.click(await screen.findByRole('link', { name: /Find the fraction/ }))
    expect(screen.queryByLabelText('Search videos and problems on mobile')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Problems' })).not.toBeInTheDocument()
  })
  it('updates suggestions as the user types and opens the chosen lesson', async () => {
    videoApi.search.mockImplementation(async (keyword) => ({ data: { data: { content: keyword === 'M' ? [
      { id: 3, title: 'Math basics' }, { id: 4, title: 'Multiplication' },
    ] : [{ id: 5, title: 'Mixed numbers', categoryName: 'Fractions', thumbnailPath: '/uploads/images/fractions.jpg' }], last: true } } }))
    const user = userEvent.setup()
    show()
    const input = screen.getByLabelText('Search videos and problems')
    await user.type(input, 'M')
    expect(await screen.findByText('Math basics')).toBeInTheDocument()
    expect(videoApi.search).toHaveBeenCalledWith('M', 0, 5)
    await user.type(input, 'i')
    expect(screen.queryByText('Math basics')).not.toBeInTheDocument()
    await waitFor(() => expect(videoApi.search).toHaveBeenLastCalledWith('Mi', 0, 5))
    const lesson = await screen.findByRole('link', { name: /Mixed numbers/ })
    expect(lesson.querySelector('img')).toHaveAttribute('src', '/uploads/images/fractions.jpg')
    await user.click(lesson)
    expect(screen.getByTestId('location')).toHaveTextContent('/videos/5')
    expect(screen.queryByText('Mixed numbers')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Problems' })).not.toBeInTheDocument()
  })

  it('keeps full search on Enter and supports mobile suggestions', async () => {
    videoApi.search.mockResolvedValue({ data: { data: { content: [{ id: 8, title: 'Algebra' }], last: true } } })
    const user = userEvent.setup()
    show()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await user.type(screen.getByLabelText('Search videos and problems on mobile'), 'Al')
    expect(await screen.findAllByText('Algebra')).not.toHaveLength(0)
    await user.keyboard('{Enter}')
    expect(screen.getByTestId('location')).toHaveTextContent('/home?q=Al')
    expect(screen.queryByLabelText('Search videos and problems on mobile')).not.toBeInTheDocument()
  })

  it('keeps the lesson link usable when a thumbnail is unavailable', async () => {
    videoApi.search.mockResolvedValue({ data: { data: { content: [{ id: 9, title: 'Geometry', thumbnailPath: '/missing.jpg' }], last: true } } })
    const user = userEvent.setup()
    show()
    await user.type(screen.getByLabelText('Search videos and problems'), 'G')
    const lesson = await screen.findByRole('link', { name: /Geometry/ })
    const image = lesson.querySelector('img')
    expect(image).toBeInTheDocument()
    fireEvent.error(image)
    expect(lesson.querySelector('img')).not.toBeInTheDocument()
    expect(lesson).toHaveAttribute('href', '/videos/9')
  })
})

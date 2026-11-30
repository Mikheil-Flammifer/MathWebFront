import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import HomePage from './HomePage'
import useVideos from '../../hooks/useVideos'

vi.mock('../../hooks/useCategories', () => ({ default: () => ({ data: [
  { id: 1, name: 'Algebra', children: [{ id: 2, name: 'Equations' }, { id: 3, name: 'Functions' }] },
  { id: 4, name: 'Geometry', children: [] },
] }) }))
vi.mock('../../hooks/useVideos', () => ({ default: vi.fn(() => ({ data: { pages: [{ content: [] }] } })) }))
vi.mock('../../store/authStore', () => ({ default: (selector) => selector({ user: { role: 'STUDENT' } }) }))
vi.mock('../../components/progress/StreakChip', () => ({ default: () => null }))

describe('video filters', () => {
  it('applies multiple subcategories and other filters to video search and clears them on category change', async () => {
    render(<MemoryRouter initialEntries={['/?q=math']}><HomePage /></MemoryRouter>)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /filter video/i }))
    await user.selectOptions(screen.getByLabelText('Main category'), '1')
    await user.click(screen.getByLabelText('Equations'))
    await user.click(screen.getByLabelText('Functions'))
    await user.selectOptions(screen.getByLabelText('Difficulty'), 'LEVEL_2_ELEMENTARY')
    await user.selectOptions(screen.getByLabelText('Access'), 'false')
    await user.selectOptions(screen.getByLabelText('Video source'), 'quest')
    await waitFor(() => expect(useVideos).toHaveBeenLastCalledWith(expect.objectContaining({ query: 'math', categoryIds: ['1', '2', '3'], level: 'LEVEL_2_ELEMENTARY', free: 'false', source: 'quest' })))
    await user.click(screen.getByRole('button', { name: /filter video/i }))
    expect(screen.getByRole('button', { name: /filter video/i })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByText('4 active')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /filter video/i }))
    expect(screen.getByLabelText('Access')).toHaveValue('false')
    await user.selectOptions(screen.getByLabelText('Main category'), '4')
    await waitFor(() => expect(useVideos).toHaveBeenLastCalledWith(expect.objectContaining({ categoryIds: ['4'] })))
  })
})

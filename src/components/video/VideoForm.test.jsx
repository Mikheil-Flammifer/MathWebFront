import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import VideoForm from './VideoForm'
import api from '../../api/axios'

vi.mock('../../api/axios', () => ({ default: { get: vi.fn() } }))

describe('video category editing', () => {
  it('preserves all selected subcategories and switches main category safely', async () => {
    api.get.mockResolvedValue({ data: { data: [
      { id: 1, name: 'Algebra', children: [{ id: 2, name: 'Equations' }, { id: 3, name: 'Functions' }] },
      { id: 4, name: 'Geometry', children: [{ id: 5, name: 'Angles' }] },
    ] } })
    const submit = vi.fn()
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={client}><VideoForm isEdit initial={{ title: 'Video lesson', categoryId: 2, parentCategoryId: 1, categories: [{ id: 1 }, { id: 2, parentId: 1 }, { id: 3, parentId: 1 }] }} onSubmit={submit} /></QueryClientProvider>)
    await screen.findByLabelText('Functions')
    expect(screen.getByLabelText('Equations')).toBeChecked()
    expect(screen.getByLabelText('Functions')).toBeChecked()
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(submit.mock.calls[0][0]).toMatchObject({ categoryId: 1, subcategoryIds: [2, 3] })
    await user.selectOptions(screen.getByLabelText('Main category'), '4')
    await user.click(screen.getByLabelText('Angles'))
    await user.click(screen.getByRole('button', { name: 'Save' }))
    expect(submit.mock.calls[1][0]).toMatchObject({ categoryId: 4, subcategoryIds: [5] })
    await user.selectOptions(screen.getByLabelText('Main category'), '')
    await user.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(submit.mock.calls[2][0]).toMatchObject({ clearCategory: true, subcategoryIds: [] }))
  })
})

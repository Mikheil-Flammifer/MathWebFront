import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import PageJump from './PageJump'

it('navigates to a valid page and rejects an invalid page', async () => {
  const onChange = vi.fn()
  const user = userEvent.setup()
  render(<PageJump page={0} totalPages={10} onChange={onChange} />)
  const input = screen.getByLabelText('Page number')
  await user.clear(input)
  await user.type(input, '7{Enter}')
  expect(onChange).toHaveBeenCalledWith(6)
  await user.clear(input)
  await user.type(input, '11{Enter}')
  expect(onChange).toHaveBeenCalledTimes(1)
})

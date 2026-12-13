import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ExpressionInput from './ExpressionInput'
import { expressionToLatex } from '../utils/expressionToLatex'

function AnswerField() {
  const [value, setValue] = useState('')
  return <ExpressionInput aria-label="Your answer" value={value} onChange={setValue} />
}

describe('algebraic expression input', () => {
  it('builds a fraction without losing denominator grouping', async () => {
    const user = userEvent.setup()
    render(<AnswerField />)
    const input = screen.getByRole('textbox', { name: 'Your answer' })
    await user.type(input, 'x')
    await user.click(screen.getByRole('button', { name: 'Insert fraction' }))
    await user.type(input, 'y+1', { skipClick: true })

    expect(input).toHaveValue('x/(y+1)')
    expect(screen.getByRole('group', { name: 'Expression preview' }).querySelector('mfrac')).not.toBeNull()
  })

  it.each([
    ['x^n', 'x^{n}'],
    ['x^-n', 'x^{-n}'],
    ['x^(1/n)', 'x^{\\frac{1}{n}}'],
    ['x/-(y+1)', '\\frac{x}{-\\left(y+1\\right)}'],
    ['x/(y+1)', '\\frac{x}{y+1}'],
    ['x/()', ''],
    ['<script>', ''],
  ])('formats %s with the correct grouping', (input, preview) => {
    expect(expressionToLatex(input)).toBe(preview)
  })
})

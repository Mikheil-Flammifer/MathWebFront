const number = /^(?:\d+(?:\.\d*)?|\.\d+)$/
const variable = /^[A-Za-z]$/

// Formats the answer syntax for display. The server parses and grades the original text.
export function expressionToLatex(input) {
  const tokens = (input.match(/\d+(?:\.\d*)?|\.\d+|\S/gu) ?? []).map((token) => (
    ({ '−': '-', '×': '*', '·': '*', '÷': '/' })[token] ?? token
  ))
  let cursor = 0
  const peek = () => tokens[cursor] ?? ''
  const take = (token) => peek() === token && ++cursor
  const withoutGroup = (part) => part.inner ?? part.latex

  function sum() {
    let result = product()
    while (peek() === '+' || peek() === '-') {
      const operator = tokens[cursor++]
      result = { latex: `${result.latex}${operator}${product().latex}` }
    }
    return result
  }

  function product() {
    let result = signed(power)
    while (true) {
      if (take('*')) result = { latex: `${result.latex}\\cdot ${signed(power).latex}` }
      else if (take('/')) result = { latex: `\\frac{${withoutGroup(result)}}{${withoutGroup(signed(power))}}` }
      else if (variable.test(peek()) || peek() === '(') result = { latex: `${result.latex}${power().latex}` }
      else return result
    }
  }

  function signed(read) {
    const sign = peek() === '+' || peek() === '-' ? tokens[cursor++] : ''
    const value = read()
    return sign ? { latex: `${sign}${value.latex}` } : value
  }

  function power() {
    const base = atom()
    if (!take('^')) return base
    const exponent = signed(atom)
    return { latex: `${base.latex}^{${withoutGroup(exponent)}}` }
  }

  function atom() {
    if (take('(')) {
      const inner = sum().latex
      if (!take(')')) throw new SyntaxError()
      return { latex: `\\left(${inner}\\right)`, inner }
    }
    const token = tokens[cursor++]
    if (!token || (!number.test(token) && !variable.test(token))) throw new SyntaxError()
    return { latex: token }
  }

  try {
    const result = sum()
    return cursor === tokens.length ? result.latex : ''
  } catch (error) {
    if (error instanceof SyntaxError) return ''
    throw error
  }
}

export const PASSWORD_RULES = [
  { id: 'len', label: 'At least 10 characters', test: p => p.length >= 10 },
  { id: 'upper', label: 'An uppercase letter', test: p => /[A-Z]/.test(p) },
  { id: 'lower', label: 'A lowercase letter', test: p => /[a-z]/.test(p) },
  { id: 'digit', label: 'A number', test: p => /\d/.test(p) },
  { id: 'symbol', label: 'A symbol, like ! or #', test: p => /[^A-Za-z0-9]/.test(p) },
]
export const passwordProblems = p => PASSWORD_RULES.filter(r => !r.test(p)).map(r => r.label)

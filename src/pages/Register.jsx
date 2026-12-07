import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PASSWORD_RULES, passwordProblems } from '../lib/passwordRules'
import { Page, Field, Button, ErrorMessage, TextLink } from '../components/ui'

export default function Register() {
  const { user, signUp } = useAuth()
  const [f, setF] = useState({ fullName: '', studentId: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  if (user) return <Navigate to="/dashboard" replace />

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    const email = f.email.trim().toLowerCase()
    if (!email.endsWith('@ustp.edu.ph')) return setError('Use your USTP email, ending in @ustp.edu.ph.')
    if (passwordProblems(f.password).length) return setError('Your password does not meet all the rules listed below it.')
    if (f.password !== f.confirm) return setError('The two passwords do not match.')
    setBusy(true)
    const { error } = await signUp({ email, password: f.password, fullName: f.fullName.trim(), studentId: f.studentId.trim() })
    setBusy(false)
    if (!error) return setDone(true)
    const m = error.message ?? String(error)
    setError(/already/i.test(m) ? 'This email already has an account. Try logging in.'
      : /password/i.test(m) ? 'This password is too weak. Follow the rules listed below the password box.'
      : /database error/i.test(m) ? 'That email or student ID could not be used. Check them and try again.' : m)
  }

  if (done) {
    return (
      <Page narrow>
        <h1 className="text-2xl font-semibold text-neutral-900">Check your email</h1>
        <p className="mt-2 text-neutral-600">
          We sent a confirmation link to {f.email}. Open it, then <TextLink to="/login">log in</TextLink>.
        </p>
      </Page>
    )
  }

  return (
    <Page narrow>
      <h1 className="text-2xl font-semibold text-neutral-900">Create your account</h1>
      <p className="mt-1 text-sm text-neutral-600">Only USTP students can join.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label="Full name" required autoComplete="name" value={f.fullName} onChange={set('fullName')} />
        <Field label="Student ID" required value={f.studentId} onChange={set('studentId')} />
        <Field label="USTP email" type="email" required autoComplete="email" placeholder="name@ustp.edu.ph" value={f.email} onChange={set('email')} />
        <div>
          <Field label="Password" type="password" required autoComplete="new-password" value={f.password} onChange={set('password')} />
          <ul className="mt-2 space-y-0.5 text-xs">
            {PASSWORD_RULES.map(r => (
              <li key={r.id} className={r.test(f.password) ? 'text-green-700' : 'text-neutral-500'}>
                {r.test(f.password) ? 'Done: ' : 'Needed: '}{r.label}
              </li>
            ))}
          </ul>
        </div>
        <Field label="Confirm password" type="password" required autoComplete="new-password" value={f.confirm} onChange={set('confirm')} />
        <ErrorMessage>{error}</ErrorMessage>
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Creating account...' : 'Create account'}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-neutral-600">
        Already have an account? <TextLink to="/login">Log in</TextLink>
      </p>
    </Page>
  )
}

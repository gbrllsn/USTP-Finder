import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Page, Field, Button, ErrorMessage, TextLink } from '../components/ui'

const friendly = msg =>
  /invalid login/i.test(msg) ? 'Wrong email or password. Check both and try again.'
  : /not confirmed/i.test(msg) ? 'Confirm your email first. Check your inbox for the link.'
  : msg

export default function Login() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  async function onSubmit(e) {
    e.preventDefault()
    setBusy(true); setError(null)
    const { error } = await signIn({ email: email.trim(), password })
    setBusy(false)
    if (error) setError(friendly(error.message ?? String(error)))
    else navigate('/dashboard')
  }

  return (
    <Page narrow>
      <h1 className="text-2xl font-semibold text-neutral-900">Log in</h1>
      <p className="mt-1 text-sm text-neutral-600">Use your USTP email.</p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label="USTP email" type="email" autoComplete="email" required
          placeholder="name@ustp.edu.ph" value={email} onChange={e => setEmail(e.target.value)} />
        <Field label="Password" type="password" autoComplete="current-password" required
          value={password} onChange={e => setPassword(e.target.value)} />
        <ErrorMessage>{error}</ErrorMessage>
        <Button type="submit" disabled={busy} className="w-full">{busy ? 'Logging in...' : 'Log in'}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-neutral-600">
        New here? <TextLink to="/register">Create an account</TextLink>
      </p>
    </Page>
  )
}

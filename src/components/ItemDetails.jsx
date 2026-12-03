// Shared details screen for lost and found items. Calls services only.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as lost from '../services/lostItems'
import * as found from '../services/foundItems'
import { submitClaim } from '../services/claims'
import { Page, Button, Spinner, ErrorMessage, StatusBadge } from './ui'

function Row({ label, value }) {
  return (
    <div>
      <dt className="text-sm text-neutral-500">{label}</dt>
      <dd className="text-neutral-900">{value || '-'}</dd>
    </div>
  )
}

function ClaimBox({ itemId }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  async function onSubmit(e) {
    e.preventDefault()
    const text = message.trim()
    if (text.length < 10) return setError('Write at least 10 characters. Describe something only the owner would know.')
    if (text.length > 1000) return setError('Keep your message under 1000 characters.')
    setBusy(true); setError(null)
    const { error } = await submitClaim(itemId, text)
    setBusy(false)
    if (error) return setError(error)
    setSent(true)
  }

  if (sent) {
    return (
      <p className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-900">
        Claim sent. An admin will review it. You can follow it under <Link to="/my-claims" className="font-medium underline">My claims</Link>.
      </p>
    )
  }
  if (!open) return <Button onClick={() => setOpen(true)} className="w-full sm:w-auto">This is mine</Button>

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-xl border border-neutral-200 p-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium text-neutral-800">Prove it is yours</span>
        <textarea rows={4} maxLength={1000} value={message} onChange={e => setMessage(e.target.value)}
          placeholder="Example: a blue pen and a school ID inside, and a scratch on the left side"
          className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900" />
        <span className="mt-1 block text-xs text-neutral-500">Only the admin sees this message.</span>
      </label>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send claim'}</Button>
        <Button type="button" variant="quiet" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  )
}

export default function ItemDetails({ type }) {
  const isLost = type === 'lost'
  const { id } = useParams()
  const { user } = useAuth()
  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    setLoading(true)
    const get = isLost ? lost.getLostItem : found.getFoundItem
    get(id).then(res => {
      if (ignore) return
      setItem(res.data)
      setError(res.error)
      setLoading(false)
    })
    return () => { ignore = true }
  }, [id, isLost])

  const back = (
    <Link to={`/${type}`} className="mb-4 inline-block text-sm text-neutral-600 hover:text-neutral-900">
      Back to {isLost ? 'lost' : 'found'} items
    </Link>
  )

  if (loading) return <Page>{back}<Spinner /></Page>
  if (error || !item) {
    return (
      <Page>
        {back}
        <ErrorMessage>{error || 'This item could not be found. It may have been removed.'}</ErrorMessage>
      </Page>
    )
  }

  const mine = user?.id === item.user_id
  const canClaim = !isLost && !mine && item.status === 'open'

  return (
    <Page>
      {back}
      {item.image_url ? (
        <img src={item.image_url} alt={item.title} className="mb-5 max-h-96 w-full rounded-xl object-cover" />
      ) : (
        <div className="mb-5 flex h-40 items-center justify-center rounded-xl bg-neutral-100 text-sm text-neutral-400">
          No photo
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">{item.title}</h1>
        <StatusBadge status={item.status} />
      </div>
      {item.description && <p className="mt-3 whitespace-pre-line text-neutral-700">{item.description}</p>}

      <dl className="mt-6 grid gap-4 sm:grid-cols-3">
        <Row label="Category" value={item.category} />
        <Row label={isLost ? 'Last seen at' : 'Found at'} value={isLost ? item.last_seen_location : item.found_location} />
        <Row label={isLost ? 'Date lost' : 'Date found'} value={isLost ? item.date_lost : item.date_found} />
      </dl>

      <div className="mt-8">
        {mine && <p className="text-sm text-neutral-600">This is your post. Manage it under <Link to="/my-posts" className="font-medium underline">My posts</Link>.</p>}
        {canClaim && <ClaimBox itemId={item.id} />}
        {!isLost && !mine && item.status !== 'open' && (
          <p className="text-sm text-neutral-600">This item is no longer open for claims.</p>
        )}
        {isLost && !mine && (
          <p className="text-sm text-neutral-600">
            Found this? <Link to="/found/new" className="font-medium text-blue-900 underline">Post it as a found item</Link> and the owner can claim it.
          </p>
        )}
      </div>
    </Page>
  )
}

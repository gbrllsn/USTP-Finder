import { useCallback, useEffect, useState } from 'react'
import { getAllClaims, reviewClaim } from '../services/claims'
import AdminNav from '../components/AdminNav'
import { Page, Button, Spinner, ErrorMessage, EmptyState } from '../components/ui'

import { getClaimMessage } from '../services/security'

function ClaimMessage({ id, fallback }) {
  const [text, setText] = useState(null)
  useEffect(() => {
    let ignore = false
    getClaimMessage(id).then(res => { if (!ignore) setText(res.error ? fallback : res.data) })
    return () => { ignore = true }
  }, [id, fallback])
  return (
    <p className="mt-3 whitespace-pre-line rounded-lg bg-neutral-50 p-3 text-sm text-neutral-800">
      {text ?? 'Decrypting...'}
    </p>
  )
}

const FILTERS = ['pending', 'approved', 'rejected', 'all']
const BADGE = {
  pending: 'bg-amber-50 text-amber-900',
  approved: 'bg-green-50 text-green-900',
  rejected: 'bg-red-50 text-red-800',
}

export default function AdminClaims() {
  const [status, setStatus] = useState('pending')
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await getAllClaims(status === 'all' ? undefined : status)
    setClaims(res.data ?? [])
    setError(res.error)
    setLoading(false)
  }, [status])

  useEffect(() => { load() }, [load])

  async function decide(claim, decision) {
    const verb = decision === 'approved' ? 'Approve' : 'Reject'
    if (!window.confirm(`${verb} this claim?`)) return
    setBusyId(claim.id); setError(null)
    const res = await reviewClaim(claim.id, decision)
    setBusyId(null)
    if (res.error) return setError(res.error)
    load()
  }

  return (
    <Page>
      <h1 className="mb-4 text-2xl font-semibold text-neutral-900">Admin</h1>
      <AdminNav />

      <div className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map(f => (
          <button key={f} onClick={() => setStatus(f)}
            className={`rounded-full px-3 py-1 text-sm ${status === f ? 'bg-blue-900 text-white' : 'border border-neutral-300 text-neutral-700'}`}>
            {f[0].toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <Spinner />
      ) : claims.length === 0 ? (
        <EmptyState title={status === 'pending' ? 'No claims are waiting for review.' : 'No claims here.'} />
      ) : (
        <ul className="space-y-3">
          {claims.map(c => {
            const item = c.found_items ?? c.found_item ?? {}
            const who = c.profiles ?? c.claimant ?? {}
            return (
              <li key={c.id} className="rounded-xl border border-neutral-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium text-neutral-900">{item.title || 'Found item'}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[c.status] || ''}`}>{c.status}</span>
                </div>
                <p className="mt-1 text-sm text-neutral-600">
                  Claimed by {who.full_name || 'a student'}{who.email ? ` (${who.email})` : ''}
                </p>
                <ClaimMessage id={c.id} fallback={c.message} />
                {c.status === 'pending' && (
                  <div className="mt-3 flex gap-2">
                    <Button disabled={busyId === c.id} onClick={() => decide(c, 'approved')}>Approve</Button>
                    <Button variant="quiet" disabled={busyId === c.id} onClick={() => decide(c, 'rejected')}>Reject</Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Page>
  )
}


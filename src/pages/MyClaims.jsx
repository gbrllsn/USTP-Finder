import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyClaims } from '../services/claims'
import { Page, Spinner, ErrorMessage, EmptyState } from '../components/ui'

const BADGE = {
  pending: 'bg-amber-50 text-amber-900',
  approved: 'bg-green-50 text-green-900',
  rejected: 'bg-red-50 text-red-800',
}
const NOTE = {
  pending: 'Waiting for an admin to review it.',
  approved: 'Approved. The admin will arrange the handover.',
  rejected: 'Not approved. Check the details and claim again with more proof if it is yours.',
}

export default function MyClaims() {
  const [claims, setClaims] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    getMyClaims().then(res => {
      if (ignore) return
      setClaims(res.data ?? [])
      setError(res.error)
      setLoading(false)
    })
    return () => { ignore = true }
  }, [])

  return (
    <Page>
      <h1 className="text-2xl font-semibold text-neutral-900">My claims</h1>
      <p className="mt-1 text-sm text-neutral-600">Items you said belong to you.</p>

      <div className="mt-5 space-y-3">
        <ErrorMessage>{error}</ErrorMessage>
        {loading ? (
          <Spinner />
        ) : claims.length === 0 ? (
          <EmptyState
            title="You have not claimed anything yet."
            action={<Link to="/found" className="font-medium text-blue-900 underline">Look through found items</Link>}
          />
        ) : (
          claims.map(c => {
            const item = c.found_items ?? c.found_item ?? {}
            return (
              <div key={c.id} className="flex gap-3 rounded-xl border border-neutral-200 p-3">
                {item.image_url ? (
                  <img src={item.image_url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-xs text-neutral-400">
                    No photo
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-medium text-neutral-900">{item.title || 'Found item'}</p>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${BADGE[c.status] || ''}`}>
                      {c.status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-neutral-600">{NOTE[c.status]}</p>
                </div>
              </div>
            )
          })
        )}
      </div>
    </Page>
  )
}

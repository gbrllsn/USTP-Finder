import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as lost from '../services/lostItems'
import * as found from '../services/foundItems'
import { Page, Button, Spinner, ErrorMessage, EmptyState, StatusBadge } from '../components/ui'

export default function MyPosts() {
  const [tab, setTab] = useState('lost')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const isLost = tab === 'lost'

  const load = useCallback(async () => {
    setLoading(true)
    const res = await (isLost ? lost.getMyLostItems() : found.getMyFoundItems())
    setItems(res.data ?? [])
    setError(res.error)
    setLoading(false)
  }, [isLost])

  useEffect(() => { load() }, [load])

  async function markDone(item) {
    setBusyId(item.id); setError(null)
    const res = await (isLost ? lost.markLostResolved(item.id) : found.markFoundReturned(item.id))
    setBusyId(null)
    if (res.error) return setError(res.error)
    load()
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return
    setBusyId(item.id); setError(null)
    const res = await (isLost ? lost.deleteLostItem(item.id) : found.deleteFoundItem(item.id))
    setBusyId(null)
    if (res.error) return setError(res.error)
    load()
  }

  const tabClass = active =>
    `flex-1 py-2.5 text-sm font-medium ${active ? 'border-b-2 border-blue-900 text-blue-900' : 'text-neutral-600'}`
  const doneLabel = isLost ? 'Mark as found' : 'Mark as returned'
  const doneStatus = isLost ? 'resolved' : 'returned'

  return (
    <Page>
      <h1 className="text-2xl font-semibold text-neutral-900">My posts</h1>

      <div className="mt-5 flex border-b border-neutral-200">
        <button className={tabClass(isLost)} onClick={() => setTab('lost')}>Lost</button>
        <button className={tabClass(!isLost)} onClick={() => setTab('found')}>Found</button>
      </div>

      <div className="mt-5 space-y-3">
        <ErrorMessage>{error}</ErrorMessage>
        {loading ? (
          <Spinner />
        ) : items.length === 0 ? (
          <EmptyState
            title={isLost ? 'You have not reported anything lost.' : 'You have not reported anything found.'}
            action={<Link to={`/${tab}/new`} className="font-medium text-blue-900 underline">
              {isLost ? 'Report a lost item' : 'Report a found item'}
            </Link>}
          />
        ) : (
          items.map(item => (
            <div key={item.id} className="rounded-xl border border-neutral-200 p-4">
              <div className="flex items-start justify-between gap-3">
                <Link to={`/${tab}/${item.id}`} className="font-medium text-neutral-900 hover:underline">
                  {item.title}
                </Link>
                <StatusBadge status={item.status} />
              </div>
              <p className="mt-1 text-sm text-neutral-500">{item.category}</p>
              <div className="mt-3 flex gap-2">
                {item.status !== doneStatus && (
                  <Button variant="quiet" disabled={busyId === item.id} onClick={() => markDone(item)}>
                    {doneLabel}
                  </Button>
                )}
                <Button variant="quiet" disabled={busyId === item.id} onClick={() => remove(item)}>
                  Delete
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </Page>
  )
}

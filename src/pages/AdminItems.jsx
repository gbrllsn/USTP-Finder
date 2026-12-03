import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { adminListItems, adminDeleteItem } from '../services/admin'
import AdminNav from '../components/AdminNav'
import { Page, Button, Spinner, ErrorMessage, EmptyState, StatusBadge } from '../components/ui'

export default function AdminItems() {
  const [type, setType] = useState('found')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await adminListItems(type)
    setItems(res.data ?? [])
    setError(res.error)
    setLoading(false)
  }, [type])

  useEffect(() => { load() }, [load])

  async function remove(item) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return
    setBusyId(item.id); setError(null)
    const res = await adminDeleteItem(type, item.id)
    setBusyId(null)
    if (res.error) return setError(res.error)
    load()
  }

  const tab = active =>
    `flex-1 py-2.5 text-sm font-medium ${active ? 'border-b-2 border-blue-900 text-blue-900' : 'text-neutral-600'}`

  return (
    <Page>
      <h1 className="mb-4 text-2xl font-semibold text-neutral-900">Admin</h1>
      <AdminNav />
      <div className="mb-5 flex border-b border-neutral-200">
        <button className={tab(type === 'found')} onClick={() => setType('found')}>Found</button>
        <button className={tab(type === 'lost')} onClick={() => setType('lost')}>Lost</button>
      </div>

      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <Spinner />
      ) : items.length === 0 ? (
        <EmptyState title="No items here." />
      ) : (
        <ul className="space-y-3">
          {items.map(item => (
            <li key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 p-3">
              <div className="min-w-0">
                <Link to={`/${type}/${item.id}`} className="block truncate font-medium text-neutral-900 hover:underline">
                  {item.title}
                </Link>
                <p className="text-sm text-neutral-500">{item.category}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusBadge status={item.status} />
                <Button variant="quiet" disabled={busyId === item.id} onClick={() => remove(item)}>Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}

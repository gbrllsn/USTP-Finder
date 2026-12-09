import { useCallback, useEffect, useState } from 'react'
import { getMyNotifications, markNotificationRead } from '../services/notifications'
import { Page, Button, Spinner, ErrorMessage, EmptyState } from '../components/ui'

const changed = () => window.dispatchEvent(new Event('notifications-changed'))

export default function Notifications() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const res = await getMyNotifications()
    setItems(res.data ?? [])
    setError(res.error)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  async function markOne(n) {
    if (n.is_read) return
    setItems(list => list.map(x => (x.id === n.id ? { ...x, is_read: true } : x)))
    const res = await markNotificationRead(n.id)
    if (res.error) { setError(res.error); load() }
    changed()
  }

  async function markAll() {
    setBusy(true); setError(null)
    const unread = items.filter(n => !n.is_read)
    const results = await Promise.all(unread.map(n => markNotificationRead(n.id)))
    setBusy(false)
    const failed = results.find(r => r.error)
    if (failed) setError(failed.error)
    await load()
    changed()
  }

  const unreadCount = items.filter(n => !n.is_read).length

  return (
    <Page>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">Notifications</h1>
        {unreadCount > 0 && (
          <Button variant="quiet" disabled={busy} onClick={markAll}>Mark all as read</Button>
        )}
      </div>
      <p className="mt-1 text-sm text-neutral-600">
        {unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up.'}
      </p>

      <div className="mt-5">
        <ErrorMessage>{error}</ErrorMessage>
        {loading ? (
          <Spinner />
        ) : items.length === 0 ? (
          <EmptyState title="You have no notifications yet." />
        ) : (
          <ul className="space-y-2">
            {items.map(n => (
              <li key={n.id}>
                <button
                  onClick={() => markOne(n)}
                  className={`w-full rounded-xl border p-4 text-left ${n.is_read ? 'border-neutral-200 bg-white' : 'border-blue-200 bg-blue-50'}`}
                >
                  <p className={`text-sm ${n.is_read ? 'text-neutral-700' : 'font-medium text-neutral-900'}`}>{n.message}</p>
                  <p className="mt-1 text-xs text-neutral-500">
                    {new Date(n.created_at).toLocaleString()}{n.is_read ? '' : '  -  tap to mark as read'}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Page>
  )
}

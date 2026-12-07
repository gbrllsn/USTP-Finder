import { useEffect, useState } from 'react'
import { listAuditLogs } from '../services/security'
import AdminNav from '../components/AdminNav'
import { Page, Button, Select, Spinner, ErrorMessage, EmptyState } from '../components/ui'

const ACTIONS = ['login', 'logout', 'login_failed', 'account_locked', 'insert', 'update', 'delete', 'role_change', 'backup', 'restore']
const PAGE_SIZE = 20

export default function AdminAudit() {
  const [action, setAction] = useState('')
  const [page, setPage] = useState(1)
  const [rows, setRows] = useState([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => { setPage(1) }, [action])

  useEffect(() => {
    let ignore = false
    setLoading(true)
    listAuditLogs({ action, page, pageSize: PAGE_SIZE }).then(res => {
      if (ignore) return
      setError(res.error)
      setCount(res.count)
      setRows(prev => (page === 1 ? res.data : [...prev, ...res.data]))
      setLoading(false)
    })
    return () => { ignore = true }
  }, [action, page])

  return (
    <Page>
      <h1 className="mb-4 text-2xl font-semibold text-neutral-900">Admin</h1>
      <AdminNav />
      <div className="mb-4 max-w-xs">
        <Select label="Filter by action" value={action} onChange={e => setAction(e.target.value)}>
          <option value="">All actions</option>
          {ACTIONS.map(a => <option key={a} value={a}>{a}</option>)}
        </Select>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      {loading && page === 1 ? (
        <Spinner />
      ) : rows.length === 0 && !error ? (
        <EmptyState title="No activity recorded yet." />
      ) : (
        <>
          <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
            {rows.map(r => (
              <li key={r.id} className="p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-neutral-900">{r.action}{r.table_name ? ` on ${r.table_name}` : ''}</span>
                  <span className="text-xs text-neutral-500">{new Date(r.created_at).toLocaleString()}</span>
                </div>
                <p className="text-neutral-600">{r.actor_email || 'unknown user'}</p>
                {r.details && Object.keys(r.details).length > 0 && (
                  <p className="mt-1 break-words text-xs text-neutral-500">
                    {Object.entries(r.details).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(', ')}
                  </p>
                )}
              </li>
            ))}
          </ul>
          {rows.length < count && (
            <div className="mt-5 text-center">
              <Button variant="quiet" disabled={loading} onClick={() => setPage(p => p + 1)}>
                {loading ? 'Loading...' : 'Show more'}
              </Button>
            </div>
          )}
        </>
      )}
    </Page>
  )
}


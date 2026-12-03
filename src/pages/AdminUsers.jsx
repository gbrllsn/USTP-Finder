import { useEffect, useState } from 'react'
import { adminListUsers } from '../services/admin'
import AdminNav from '../components/AdminNav'
import { Page, Spinner, ErrorMessage, EmptyState } from '../components/ui'

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    adminListUsers().then(res => {
      if (ignore) return
      setUsers(res.data ?? [])
      setError(res.error)
      setLoading(false)
    })
    return () => { ignore = true }
  }, [])

  return (
    <Page>
      <h1 className="mb-4 text-2xl font-semibold text-neutral-900">Admin</h1>
      <AdminNav />
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <Spinner />
      ) : users.length === 0 ? (
        <EmptyState title="No users yet." />
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-xl border border-neutral-200">
          {users.map(u => (
            <li key={u.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-neutral-900">{u.full_name || 'No name'}</p>
                <p className="truncate text-sm text-neutral-500">{u.email}{u.student_id ? `, ID ${u.student_id}` : ''}</p>
              </div>
              <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-700">{u.role}</span>
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}

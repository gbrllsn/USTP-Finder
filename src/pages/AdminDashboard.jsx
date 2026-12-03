import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminStats } from '../services/admin'
import AdminNav from '../components/AdminNav'
import { Page, Spinner, ErrorMessage } from '../components/ui'

export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    getAdminStats().then(res => {
      if (ignore) return
      setStats(res.data)
      setError(res.error)
      setLoading(false)
    })
    return () => { ignore = true }
  }, [])

  const cards = stats && [
    { label: 'Claims waiting for review', value: stats.pendingClaims, to: '/admin/claims' },
    { label: 'Lost items', value: stats.lostItems, to: '/admin/items' },
    { label: 'Found items', value: stats.foundItems, to: '/admin/items' },
    { label: 'Users', value: stats.users, to: '/admin/users' },
  ]

  return (
    <Page>
      <h1 className="mb-4 text-2xl font-semibold text-neutral-900">Admin</h1>
      <AdminNav />
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <Spinner />
      ) : cards ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {cards.map(c => (
            <Link key={c.label} to={c.to} className="rounded-xl border border-neutral-200 p-4 hover:border-neutral-400">
              <p className="text-3xl font-semibold text-neutral-900">{c.value ?? 0}</p>
              <p className="mt-1 text-sm text-neutral-600">{c.label}</p>
            </Link>
          ))}
        </div>
      ) : null}
    </Page>
  )
}

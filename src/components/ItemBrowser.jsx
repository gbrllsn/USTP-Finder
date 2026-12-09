// Shared list screen for LostList and FoundList. Pages only call services.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import * as lost from '../services/lostItems'
import * as found from '../services/foundItems'
import { CATEGORIES } from '../lib/constants'
import ItemCard from './ItemCard'
import { Page, Button, Select, Spinner, ErrorMessage, EmptyState } from './ui'

const PAGE_SIZE = 12

export default function ItemBrowser({ type }) {
  const isLost = type === 'lost'
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [category, setCategory] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [items, setItems] = useState([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => { setPage(1) }, [term, category, status, type])

  useEffect(() => {
    let ignore = false
    setLoading(true)
    const get = isLost ? lost.getLostItems : found.getFoundItems
    get({ search: term, category, status, page, pageSize: PAGE_SIZE }).then(res => {
      if (ignore) return
      setError(res.error)
      setCount(res.count ?? 0)
      setItems(prev => (page === 1 ? res.data ?? [] : [...prev, ...(res.data ?? [])]))
      setLoading(false)
    })
    return () => { ignore = true }
  }, [term, category, status, page, type, isLost])

  return (
    <Page>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-neutral-900">
          {isLost ? 'Lost items' : 'Found items'}
        </h1>
        <Link
          to={`/${type}/new`}
          className="rounded-lg bg-blue-900 px-4 py-2 text-sm font-medium text-white"
        >
          {isLost ? 'Report lost item' : 'Report found item'}
        </Link>
      </div>

      <form
        onSubmit={e => { e.preventDefault(); setTerm(search.trim()) }}
        className="mb-5 space-y-2"
      >
        <div className="flex gap-2">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or description"
            aria-label="Search items"
            className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base outline-none focus:border-blue-900"
          />
          <Button type="submit">Search</Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select label="Category" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Select label="Status" value={status} onChange={e => setStatus(e.target.value)}>
            <option value="">Any status</option>
            <option value="open">Open</option>
            <option value={isLost ? 'resolved' : 'claimed'}>{isLost ? 'Resolved' : 'Claimed'}</option>
            {!isLost && <option value="returned">Returned</option>}
          </Select>
        </div>
      </form>

      <ErrorMessage>{error}</ErrorMessage>

      {loading && page === 1 ? (
        <Spinner />
      ) : items.length === 0 && !error ? (
        <EmptyState
          title="No items match your search."
          action={<Button variant="quiet" onClick={() => { setSearch(''); setTerm(''); setCategory(''); setStatus('') }}>Clear filters</Button>}
        />
      ) : (
        <>
          <ul className="grid gap-3 md:grid-cols-2">
            {items.map(item => (
              <li key={item.id}><ItemCard item={item} type={type} /></li>
            ))}
          </ul>
          {items.length < count && (
            <div className="mt-6 text-center">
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

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as lost from '../services/lostItems'
import * as found from '../services/foundItems'
import ItemCard from '../components/ItemCard'
import { Page, Spinner, ErrorMessage } from '../components/ui'

const action = 'block rounded-xl border border-neutral-200 p-4 hover:border-neutral-400'

export default function Dashboard() {
  const { profile } = useAuth()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let ignore = false
    Promise.all([lost.getMyLostItems(), found.getMyFoundItems()]).then(([l, f]) => {
      if (ignore) return
      setError(l.error || f.error)
      const all = [
        ...(l.data ?? []).map(i => ({ ...i, _type: 'lost' })),
        ...(f.data ?? []).map(i => ({ ...i, _type: 'found' })),
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      setPosts(all.slice(0, 4))
      setLoading(false)
    })
    return () => { ignore = true }
  }, [])

  const first = profile?.full_name?.split(' ')[0]

  return (
    <Page>
      <h1 className="text-2xl font-semibold text-neutral-900">
        {first ? `Hi, ${first}` : 'Welcome'}
      </h1>
      <p className="mt-1 text-neutral-600">What do you need today?</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link to="/lost/new" className={action}>
          <p className="font-medium text-neutral-900">I lost something</p>
          <p className="text-sm text-neutral-600">Post it so finders can reach you.</p>
        </Link>
        <Link to="/found/new" className={action}>
          <p className="font-medium text-neutral-900">I found something</p>
          <p className="text-sm text-neutral-600">Post it so the owner can claim it.</p>
        </Link>
        <Link to="/found" className={action}>
          <p className="font-medium text-neutral-900">Look through found items</p>
          <p className="text-sm text-neutral-600">Is yours already here?</p>
        </Link>
        <Link to="/lost" className={action}>
          <p className="font-medium text-neutral-900">Look through lost items</p>
          <p className="text-sm text-neutral-600">Maybe you can help someone.</p>
        </Link>
      </div>

      <h2 className="mb-3 mt-10 text-lg font-semibold text-neutral-900">Your latest posts</h2>
      <ErrorMessage>{error}</ErrorMessage>
      {loading ? (
        <Spinner />
      ) : posts.length === 0 ? (
        <p className="text-sm text-neutral-600">You have not posted anything yet.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {posts.map(p => (
            <li key={`${p._type}-${p.id}`}><ItemCard item={p} type={p._type} /></li>
          ))}
        </ul>
      )}
    </Page>
  )
}

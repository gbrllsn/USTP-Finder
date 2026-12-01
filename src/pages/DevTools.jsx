// TEMPORARY test page for Trix. Only exists in dev mode at /dev.
// Delete this file (and its route in App.jsx) before the final deploy.
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { CATEGORIES, LOCATIONS } from '../lib/constants'
import * as lost from '../services/lostItems'
import * as found from '../services/foundItems'

const input = 'border rounded px-2 py-1 w-full'
const btn = 'rounded bg-blue-700 px-3 py-1 text-white hover:bg-blue-800'

export default function DevTools() {
  const { user, profile, isAdmin, loading, signIn, signOut } = useAuth()
  const [out, setOut] = useState('Results show here.')
  const [login, setLogin] = useState({ email: '', password: '' })
  const [type, setType] = useState('lost')
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: CATEGORIES[0],
    location: LOCATIONS[0],
    date: new Date().toISOString().slice(0, 10),
  })
  const [file, setFile] = useState(null)
  const [f, setF] = useState({ search: '', category: '', location: '', status: '' })
  const [id, setId] = useState('')

  const show = (label, res) => setOut(`${label}\n` + JSON.stringify(res, null, 2))
  const svc = type === 'lost' ? lost : found

  async function doLogin() {
    const { error } = await signIn(login)
    show('login', { error: error?.message ?? null })
  }

  async function doCreate() {
    const values =
      type === 'lost'
        ? { title: form.title, description: form.description, category: form.category, last_seen_location: form.location, date_lost: form.date }
        : { title: form.title, description: form.description, category: form.category, found_location: form.location, date_found: form.date }
    const res = await (type === 'lost' ? lost.createLostItem(values, file) : found.createFoundItem(values, file))
    show('create ' + type, res)
  }

  const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v))
  const doList = async () =>
    show('list ' + type, await (type === 'lost' ? lost.getLostItems(clean(f)) : found.getFoundItems(clean(f))))
  const doMine = async () =>
    show('mine ' + type, await (type === 'lost' ? lost.getMyLostItems() : found.getMyFoundItems()))
  const doOne = async () =>
    show('get one', await (type === 'lost' ? lost.getLostItem(id) : found.getFoundItem(id)))
  const doDone = async () =>
    show('mark done', await (type === 'lost' ? lost.markLostResolved(id) : found.markFoundReturned(id)))
  const doDelete = async () =>
    show('delete', await (type === 'lost' ? lost.deleteLostItem(id) : found.deleteFoundItem(id)))

  if (loading) return <p className="p-6">Loading...</p>

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">Dev tools (temporary)</h1>

      <section className="space-y-2 rounded border p-4">
        <h2 className="font-semibold">1. Account</h2>
        {user ? (
          <p>
            Logged in as <b>{user.email}</b> | name: {profile?.full_name || '-'} | admin: {String(isAdmin)}{' '}
            <button className={btn} onClick={signOut}>Log out</button>
          </p>
        ) : (
          <div className="flex gap-2">
            <input className={input} placeholder="email" value={login.email} onChange={(e) => setLogin({ ...login, email: e.target.value })} />
            <input className={input} placeholder="password" type="password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} />
            <button className={btn} onClick={doLogin}>Log in</button>
          </div>
        )}
      </section>

      <section className="space-y-2 rounded border p-4">
        <h2 className="font-semibold">2. Which list?</h2>
        <select className={input} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="lost">Lost items</option>
          <option value="found">Found items</option>
        </select>
      </section>

      <section className="space-y-2 rounded border p-4">
        <h2 className="font-semibold">3. Create an item</h2>
        <input className={input} placeholder="title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <input className={input} placeholder="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <select className={input} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className={input} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
          {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <input className={input} type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <input type="file" onChange={(e) => setFile(e.target.files[0] ?? null)} />
        <div><button className={btn} onClick={doCreate}>Create</button></div>
      </section>

      <section className="space-y-2 rounded border p-4">
        <h2 className="font-semibold">4. List, search and filter</h2>
        <input className={input} placeholder="search" value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })} />
        <select className={input} value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
          <option value="">any category</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select className={input} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })}>
          <option value="">any location</option>
          {LOCATIONS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <input className={input} placeholder="status (open, resolved, claimed, returned)" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} />
        <div className="flex gap-2">
          <button className={btn} onClick={doList}>List with filters</button>
          <button className={btn} onClick={doMine}>My items</button>
        </div>
      </section>

      <section className="space-y-2 rounded border p-4">
        <h2 className="font-semibold">5. One item by id</h2>
        <input className={input} placeholder="paste an item id" value={id} onChange={(e) => setId(e.target.value)} />
        <div className="flex gap-2">
          <button className={btn} onClick={doOne}>Get</button>
          <button className={btn} onClick={doDone}>Mark resolved/returned</button>
          <button className={btn} onClick={doDelete}>Delete</button>
        </div>
      </section>

      <pre className="overflow-x-auto rounded bg-gray-900 p-4 text-sm text-green-300">{out}</pre>
    </div>
  )
}

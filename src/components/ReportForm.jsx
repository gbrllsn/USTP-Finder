// Shared report form for lost and found items. Calls services only.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as lost from '../services/lostItems'
import * as found from '../services/foundItems'
import { validateImage } from '../services/imageUpload'
import { CATEGORIES, LOCATIONS } from '../lib/constants'
import { Page, Field, Select, Button, ErrorMessage } from './ui'

const today = () => new Date().toISOString().slice(0, 10)

export default function ReportForm({ type }) {
  const isLost = type === 'lost'
  const navigate = useNavigate()
  const [f, setF] = useState({ title: '', description: '', category: '', location: '', date: today() })
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = k => e => setF({ ...f, [k]: e.target.value })

  useEffect(() => {
    if (!file) return setPreview(null)
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function onFile(e) {
    const picked = e.target.files[0] ?? null
    if (picked) {
      const problem = validateImage(picked)
      if (problem) { setError(problem); e.target.value = ''; return setFile(null) }
    }
    setError(null)
    setFile(picked)
  }

  async function onSubmit(e) {
    e.preventDefault()
    setError(null)
    const title = f.title.trim()
    if (title.length < 3 || title.length > 100) return setError('The title needs 3 to 100 characters.')
    if (f.description.length > 1000) return setError('The description can be up to 1000 characters.')
    if (!f.category) return setError('Choose a category.')
    if (!f.location) return setError(isLost ? 'Choose where you last saw it.' : 'Choose where you found it.')

    const values = isLost
      ? { title, description: f.description.trim(), category: f.category, last_seen_location: f.location, date_lost: f.date }
      : { title, description: f.description.trim(), category: f.category, found_location: f.location, date_found: f.date }

    setBusy(true)
    const create = isLost ? lost.createLostItem : found.createFoundItem
    const { data, error } = await create(values, file)
    setBusy(false)
    if (error) return setError(error)
    navigate(`/${type}`, { state: { posted: data?.id } })
  }

  return (
    <Page narrow>
      <h1 className="text-2xl font-semibold text-neutral-900">
        {isLost ? 'Report a lost item' : 'Report a found item'}
      </h1>
      <p className="mt-1 text-sm text-neutral-600">
        {isLost
          ? 'Describe what you lost so a finder can recognize it.'
          : 'Describe what you found. Leave out details only the owner would know.'}
      </p>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <Field label="What is it?" required maxLength={100} placeholder="Black umbrella"
          value={f.title} onChange={set('title')} />

        <label className="block">
          <span className="mb-1 block text-sm font-medium text-neutral-800">Description (optional)</span>
          <textarea rows={3} maxLength={1000} value={f.description} onChange={set('description')}
            placeholder="Color, brand, marks, what is inside"
            className="w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900" />
        </label>

        <div>
          <span className="mb-1 block text-sm font-medium text-neutral-800">Category</span>
          <Select label="Category" value={f.category} onChange={set('category')}>
            <option value="">Choose a category</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>

        <div>
          <span className="mb-1 block text-sm font-medium text-neutral-800">
            {isLost ? 'Where did you last see it?' : 'Where did you find it?'}
          </span>
          <Select label="Location" value={f.location} onChange={set('location')}>
            <option value="">Choose a place</option>
            {LOCATIONS.map(l => <option key={l} value={l}>{l}</option>)}
          </Select>
        </div>

        <Field label={isLost ? 'Date lost' : 'Date found'} type="date" required max={today()}
          value={f.date} onChange={set('date')} />

        <div>
          <span className="mb-1 block text-sm font-medium text-neutral-800">Photo (optional)</span>
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile}
            className="block w-full text-sm text-neutral-700 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-4 file:py-2.5 file:text-sm file:font-medium" />
          <span className="mt-1 block text-xs text-neutral-500">JPG, PNG or WEBP, up to 5MB.</span>
          {preview && <img src={preview} alt="Preview of your photo" className="mt-3 h-40 w-40 rounded-lg object-cover" />}
        </div>

        <ErrorMessage>{error}</ErrorMessage>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? 'Posting...' : isLost ? 'Post lost item' : 'Post found item'}
        </Button>
      </form>
    </Page>
  )
}

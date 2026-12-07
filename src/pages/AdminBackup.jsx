import { useState } from 'react'
import { exportBackup, restoreBackup } from '../services/security'
import AdminNav from '../components/AdminNav'
import { Page, Button, ErrorMessage } from '../components/ui'

export default function AdminBackup() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [note, setNote] = useState(null)

  async function onBackup() {
    setBusy(true); setError(null); setNote(null)
    const { data, error } = await exportBackup()
    setBusy(false)
    if (error) return setError(error)
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ustp-finder-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setNote('Backup downloaded. Keep the file somewhere safe and private.')
  }

  async function onRestore(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setError(null); setNote(null)
    let backup
    try { backup = JSON.parse(await file.text()) } catch { return setError('That file is not a valid backup.') }
    if (!backup || !backup.found_items || !backup.lost_items) return setError('That file is not a USTP Finder backup.')
    if (!window.confirm('Restore missing items from this backup? Existing data will not be changed.')) return
    setBusy(true)
    const { data, error } = await restoreBackup(backup)
    setBusy(false)
    if (error) return setError(error)
    setNote(`Restored ${data.lost_items} lost items, ${data.found_items} found items, ${data.claims} claims and ${data.notifications} notifications.`)
  }

  return (
    <Page>
      <h1 className="mb-4 text-2xl font-semibold text-neutral-900">Admin</h1>
      <AdminNav />
      <div className="space-y-6">
        <section className="rounded-xl border border-neutral-200 p-4">
          <h2 className="font-medium text-neutral-900">Back up</h2>
          <p className="mt-1 text-sm text-neutral-600">Download all users, items, claims, notifications and the audit log as one file. Claim messages stay encrypted.</p>
          <Button className="mt-3" disabled={busy} onClick={onBackup}>{busy ? 'Working...' : 'Download backup'}</Button>
        </section>
        <section className="rounded-xl border border-neutral-200 p-4">
          <h2 className="font-medium text-neutral-900">Restore</h2>
          <p className="mt-1 text-sm text-neutral-600">Put back items, claims and notifications that were deleted. Rows that still exist are left alone. User accounts are not restored.</p>
          <input type="file" accept="application/json" disabled={busy} onChange={onRestore}
            className="mt-3 block w-full text-sm text-neutral-700 file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-4 file:py-2.5 file:text-sm file:font-medium" />
        </section>
        <ErrorMessage>{error}</ErrorMessage>
        {note && <p className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">{note}</p>}
      </div>
    </Page>
  )
}

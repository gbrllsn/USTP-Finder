// src/services/admin.js (owner: Sean)
// ADMIN ONLY helpers. Every function is async and returns { data, error } (lists also return count).
// The real protection is RLS in the database; the admin check here just gives a clear message.
import { supabase } from '../lib/supabaseClient'

const TABLES = { lost: 'lost_items', found: 'found_items' }
const BUCKET = 'item-images'

async function isCurrentUserAdmin() {
  const { data, error } = await supabase.rpc('is_admin')
  return !error && data === true
}

/** data: { users, lostItems, foundItems, pendingClaims } (all numbers) */
export async function getAdminStats() {
  if (!(await isCurrentUserAdmin())) return { data: null, error: 'Admins only.' }

  const head = { count: 'exact', head: true }
  const [users, lost, found, pending] = await Promise.all([
    supabase.from('profiles').select('id', head),
    supabase.from('lost_items').select('id', head),
    supabase.from('found_items').select('id', head),
    supabase.from('claims').select('id', head).eq('status', 'pending'),
  ])

  const failed = [users, lost, found, pending].find((r) => r.error)
  if (failed) return { data: null, error: failed.error.message }

  return {
    data: {
      users: users.count ?? 0,
      lostItems: lost.count ?? 0,
      foundItems: found.count ?? 0,
      pendingClaims: pending.count ?? 0,
    },
    error: null,
  }
}

/**
 * type is 'lost' or 'found'. Newest first.
 * Each item has all its columns plus profiles: { full_name, email } (admin can see who posted).
 */
export async function adminListItems(type) {
  const table = TABLES[type]
  if (!table) return { data: [], count: 0, error: "Type must be 'lost' or 'found'." }
  if (!(await isCurrentUserAdmin())) return { data: [], count: 0, error: 'Admins only.' }

  const { data, count, error } = await supabase
    .from(table)
    .select('*, profiles(full_name, email)', { count: 'exact' })
    .order('created_at', { ascending: false })

  if (error) return { data: [], count: 0, error: error.message }
  return { data: data ?? [], count: count ?? 0, error: null }
}

/** Delete any lost/found item (claims on it are deleted too) and its photo. data = { id } */
export async function adminDeleteItem(type, id) {
  const table = TABLES[type]
  if (!table) return { data: null, error: "Type must be 'lost' or 'found'." }
  if (!id) return { data: null, error: 'No item selected.' }
  if (!(await isCurrentUserAdmin())) return { data: null, error: 'Admins only.' }

  const { data: item, error: readError } = await supabase
    .from(table)
    .select('id, image_url')
    .eq('id', id)
    .maybeSingle()
  if (readError) return { data: null, error: readError.message }
  if (!item) return { data: null, error: 'Item not found.' }

  const { data: deleted, error } = await supabase
    .from(table)
    .delete()
    .eq('id', id)
    .select('id')
  if (error) return { data: null, error: error.message }
  if (!deleted || deleted.length === 0) {
    return { data: null, error: 'Could not delete this item.' }
  }

  // Best effort: remove the photo too. A failure here must not hide the successful delete.
  const marker = `/${BUCKET}/`
  if (item.image_url && item.image_url.includes(marker)) {
    const path = decodeURIComponent(item.image_url.split(marker)[1].split('?')[0])
    await supabase.storage.from(BUCKET).remove([path])
  }

  return { data: { id }, error: null }
}

/** All users, newest first: { id, full_name, student_id, email, role, created_at } */
export async function adminListUsers() {
  if (!(await isCurrentUserAdmin())) return { data: [], count: 0, error: 'Admins only.' }

  const { data, count, error } = await supabase
    .from('profiles')
    .select('id, full_name, student_id, email, role, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })

  if (error) return { data: [], count: 0, error: error.message }
  return { data: data ?? [], count: count ?? 0, error: null }
}

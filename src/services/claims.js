// src/services/claims.js (owner: Sean)
// Every function is async and returns { data, error } (lists also return count).
// error is null on success, or a plain text message (string) on failure.
import { supabase } from '../lib/supabaseClient'

const CLAIM_STATUSES = ['pending', 'approved', 'rejected']
const DECISIONS = ['approved', 'rejected']

// Is the logged-in user an admin? (The database enforces this too. This only gives a clear message.)
async function isCurrentUserAdmin() {
  const { data, error } = await supabase.rpc('is_admin')
  return !error && data === true
}

/**
 * Student sends a claim on a FOUND item.
 * Rules: message 10 to 1000 characters, not your own item, item must be open,
 * and you cannot claim the same item twice.
 * data on success: the new claim row.
 */
export async function submitClaim(foundItemId, message) {
  const text = typeof message === 'string' ? message.trim() : ''
  if (!foundItemId) return { data: null, error: 'No item selected.' }
  if (text.length < 10) {
    return { data: null, error: 'Your message must be at least 10 characters.' }
  }
  if (text.length > 1000) {
    return { data: null, error: 'Your message must be 1000 characters or less.' }
  }

  const { data: userData, error: userError } = await supabase.auth.getUser()
  const user = userData?.user
  if (userError || !user) return { data: null, error: 'Please log in first.' }

  const { data: item, error: itemError } = await supabase
    .from('found_items')
    .select('id, user_id, status')
    .eq('id', foundItemId)
    .maybeSingle()
  if (itemError) return { data: null, error: itemError.message }
  if (!item) return { data: null, error: 'This item could not be found.' }
  if (item.user_id === user.id) {
    return { data: null, error: 'You cannot claim your own item.' }
  }
  if (item.status !== 'open') {
    return { data: null, error: 'This item is no longer open for claims.' }
  }

  const { data: existing, error: existingError } = await supabase
    .from('claims')
    .select('id')
    .eq('found_item_id', foundItemId)
    .eq('claimant_id', user.id)
    .maybeSingle()
  if (existingError) return { data: null, error: existingError.message }
  if (existing) {
    return { data: null, error: 'You have already claimed this item.' }
  }

  const { data, error } = await supabase
    .from('claims')
    .insert({ found_item_id: foundItemId, claimant_id: user.id, message: text })
    .select()
    .single()

  if (error) {
    // 23505 = unique violation (double click or two tabs), 42501 = blocked by RLS
    if (error.code === '23505') {
      return { data: null, error: 'You have already claimed this item.' }
    }
    if (error.code === '42501') {
      return { data: null, error: 'You are not allowed to claim this item.' }
    }
    return { data: null, error: error.message }
  }
  return { data, error: null }
}

/**
 * The logged-in student's own claims, newest first.
 * Each claim: { id, found_item_id, claimant_id, message, status, reviewed_by, created_at,
 *               found_items: { id, title, image_url, status } }
 */
export async function getMyClaims() {
  const { data: userData } = await supabase.auth.getUser()
  const user = userData?.user
  if (!user) return { data: [], count: 0, error: 'Please log in first.' }

  const { data, count, error } = await supabase
    .from('claims')
    .select('*, found_items(id, title, image_url, status)', { count: 'exact' })
    .eq('claimant_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return { data: [], count: 0, error: error.message }
  return { data: data ?? [], count: count ?? 0, error: null }
}

/**
 * ADMIN ONLY. All claims, newest first. status is optional: 'pending' | 'approved' | 'rejected'.
 * Each claim: { ...claim fields,
 *               found_items: { id, title, image_url, status },
 *               profiles:    { full_name, email }   <- the person who sent the claim }
 */
export async function getAllClaims(status) {
  if (status && !CLAIM_STATUSES.includes(status)) {
    return { data: [], count: 0, error: 'Invalid status filter.' }
  }
  if (!(await isCurrentUserAdmin())) {
    return { data: [], count: 0, error: 'Admins only.' }
  }

  let query = supabase
    .from('claims')
    .select(
      '*, found_items(id, title, image_url, status), ' +
        'profiles!claimant_id(full_name, email)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
  if (status) query = query.eq('status', status)

  const { data, count, error } = await query
  if (error) return { data: [], count: 0, error: error.message }
  return { data: data ?? [], count: count ?? 0, error: null }
}

/**
 * ADMIN ONLY. decision is 'approved' or 'rejected'.
 * Approved also sets the found item status to 'claimed' (one database transaction).
 * The claimant gets a notification automatically (database trigger).
 * data on success: the updated claim row.
 */
export async function reviewClaim(claimId, decision) {
  if (!claimId) return { data: null, error: 'No claim selected.' }
  if (!DECISIONS.includes(decision)) {
    return { data: null, error: 'Decision must be approved or rejected.' }
  }
  if (!(await isCurrentUserAdmin())) {
    return { data: null, error: 'Admins only.' }
  }

  const { data, error } = await supabase.rpc('review_claim', {
    p_claim_id: claimId,
    p_decision: decision,
  })
  if (error) return { data: null, error: error.message }
  return { data, error: null }
}

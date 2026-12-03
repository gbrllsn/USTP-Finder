// src/services/notifications.js (owner: Sean)
// Every function is async and returns { data, error } (lists also return count).
import { supabase } from '../lib/supabaseClient'

// getSession reads the local session (no network), good for the Navbar badge that runs often.
// The database (RLS) still only lets a user see their own notifications.
async function currentUserId() {
  const { data } = await supabase.auth.getSession()
  return data?.session?.user?.id ?? null
}

/**
 * The logged-in user's notifications, newest first.
 * Each: { id, user_id, message, is_read, created_at }
 */
export async function getMyNotifications() {
  const userId = await currentUserId()
  if (!userId) return { data: [], count: 0, error: 'Please log in first.' }

  const { data, count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100)

  if (error) return { data: [], count: 0, error: error.message }
  return { data: data ?? [], count: count ?? 0, error: null }
}

/** data = number of unread notifications (0 when none). */
export async function getUnreadCount() {
  const userId = await currentUserId()
  if (!userId) return { data: 0, error: 'Please log in first.' }

  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false)

  if (error) return { data: 0, error: error.message }
  return { data: count ?? 0, error: null }
}

/** Mark one of your own notifications as read. data = the updated row. */
export async function markNotificationRead(id) {
  if (!id) return { data: null, error: 'No notification selected.' }
  const userId = await currentUserId()
  if (!userId) return { data: null, error: 'Please log in first.' }

  const { data, error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
    .eq('user_id', userId)
    .select()

  if (error) return { data: null, error: error.message }
  if (!data || data.length === 0) {
    return { data: null, error: 'Notification not found.' }
  }
  return { data: data[0], error: null }
}

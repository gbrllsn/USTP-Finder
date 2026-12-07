// Lockout and audit log. Every function returns { data, error }.
import { supabase } from '../lib/supabaseClient'

const msg = e => (e ? e.message ?? String(e) : null)

export async function getLockSeconds(email) {
  const { data, error } = await supabase.rpc('login_lock_seconds', { p_email: email })
  return { data: data ?? 0, error: msg(error) }
}
export async function recordFailedLogin(email) {
  const { data, error } = await supabase.rpc('record_failed_login', { p_email: email })
  return { data: data ?? 0, error: msg(error) }
}
export async function clearFailedAttempts() {
  const { error } = await supabase.rpc('clear_my_failed_attempts')
  return { data: null, error: msg(error) }
}
export async function logEvent(action) {
  const { error } = await supabase.rpc('log_event', { p_action: action })
  return { data: null, error: msg(error) }
}
export async function listAuditLogs({ action, page = 1, pageSize = 20 } = {}) {
  let q = supabase.from('audit_logs').select('*', { count: 'exact' }).order('created_at', { ascending: false })
  if (action) q = q.eq('action', action)
  const from = (page - 1) * pageSize
  const { data, count, error } = await q.range(from, from + pageSize - 1)
  return { data: data ?? [], count: count ?? 0, error: msg(error) }
}

export async function getClaimMessage(id) {
  const { data, error } = await supabase.rpc('get_claim_message', { p_claim_id: id })
  return { data, error: msg(error) }
}

export async function exportBackup() {
  const { data, error } = await supabase.rpc('export_backup')
  return { data, error: msg(error) }
}
export async function restoreBackup(backup) {
  const { data, error } = await supabase.rpc('restore_backup', { p: backup })
  return { data, error: msg(error) }
}

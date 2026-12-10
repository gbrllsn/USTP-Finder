// Owner: Trix. Shared logic for lostItems.js and foundItems.js.
// Pages never import this file. They use lostItems.js and foundItems.js.
import { supabase } from '../lib/supabaseClient'
import { DEFAULT_PAGE_SIZE } from '../lib/constants'
import { uploadItemImage } from './imageUpload'

const errText = (e) => e?.message || 'Something went wrong. Please try again.'

async function currentUserId() {
  const {
    data: { session },
  } = await supabase.auth.getSession()
  return session?.user?.id ?? null
}

// Returns an error message, or null if the values are fine.
// partial = true (updates) only checks the fields that were given.
function validate(values, cfg, partial = false) {
  const has = (k) => !partial || k in values
  const text = (v) => (typeof v === 'string' ? v.trim() : v)

  if (has('title')) {
    const t = text(values.title) || ''
    if (t.length < 3 || t.length > 100) return 'Title must be 3 to 100 characters.'
  }
  if (has('description') && values.description && values.description.length > 1000) {
    return 'Description must be 1000 characters or less.'
  }
  if (has('category') && !text(values.category)) return 'Please choose a category.'
  if (has(cfg.locationCol) && !text(values[cfg.locationCol])) return 'Please choose a location.'
  if (has(cfg.dateCol) && !values[cfg.dateCol]) return 'Please choose a date.'
  return null
}

// Only these fields can ever be written. Blocks sneaking in status or user_id.
function pickAllowed(values, cfg) {
  const allowed = ['title', 'description', 'category', cfg.locationCol, cfg.dateCol]
  const out = {}
  for (const k of allowed) {
    if (k in values) out[k] = typeof values[k] === 'string' ? values[k].trim() : values[k]
  }
  return out
}

export function makeItemService(cfg) {
  // cfg: { table, locationCol, dateCol, doneStatus }

  async function create(values = {}, imageFile) {
    const userId = await currentUserId()
    if (!userId) return { data: null, error: 'You must be logged in.' }

    const problem = validate(values, cfg)
    if (problem) return { data: null, error: problem }

    // Upload the image first. If it fails, do not create the item.
    const { url, error: imgError } = await uploadItemImage(imageFile)
    if (imgError) return { data: null, error: imgError }

    const row = { ...pickAllowed(values, cfg), user_id: userId, image_url: url }
    const { data, error } = await supabase.from(cfg.table).insert(row).select().single()
    if (error) return { data: null, error: errText(error) }
    return { data, error: null }
  }

  async function list(filters = {}) {
    const {
      search,
      category,
      location,
      status,
      dateFrom,
      dateTo,
      page = 1,
      pageSize = DEFAULT_PAGE_SIZE,
    } = filters

    let query = supabase.from(cfg.table).select('*', { count: 'exact' })

    if (search && search.trim()) {
      // Keep only letters, numbers, spaces and a few safe symbols.
      // Anything else (quotes, =, commas, brackets, %, _) could break the filter.
      const term = search
        .trim()
        .replace(/[^\p{L}\p{N} .@#-]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 100)
      if (!term) return { data: [], count: 0, error: null }
      query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`)
    }
    if (category) query = query.eq('category', category)
    if (location) query = query.eq(cfg.locationCol, location)
    if (status) query = query.eq('status', status)
    if (dateFrom) query = query.gte(cfg.dateCol, dateFrom)
    if (dateTo) query = query.lte(cfg.dateCol, dateTo)

    const from = (Math.max(page, 1) - 1) * pageSize
    query = query.order('created_at', { ascending: false }).range(from, from + pageSize - 1)

    const { data, count, error } = await query
    if (error) return { data: [], count: 0, error: errText(error) }
    return { data: data ?? [], count: count ?? 0, error: null }
  }

  async function getOne(id) {
    const { data, error } = await supabase.from(cfg.table).select('*').eq('id', id).maybeSingle()
    if (error) return { data: null, error: errText(error) }
    if (!data) return { data: null, error: 'Item not found.' }
    return { data, error: null }
  }

  async function getMine() {
    const userId = await currentUserId()
    if (!userId) return { data: [], error: 'You must be logged in.' }
    const { data, error } = await supabase
      .from(cfg.table)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) return { data: [], error: errText(error) }
    return { data: data ?? [], error: null }
  }

  // RLS silently updates 0 rows if you are not allowed, so we check the result.
  async function setStatus(id, status) {
    const { data, error } = await supabase
      .from(cfg.table)
      .update({ status })
      .eq('id', id)
      .select()
    if (error) return { data: null, error: errText(error) }
    if (!data || data.length === 0) {
      return { data: null, error: 'Not allowed, or the item was not found.' }
    }
    return { data: data[0], error: null }
  }

  async function remove(id) {
    const { data, error } = await supabase.from(cfg.table).delete().eq('id', id).select()
    if (error) return { data: null, error: errText(error) }
    if (!data || data.length === 0) {
      return { data: null, error: 'Not allowed, or the item was not found.' }
    }
    return { data: data[0], error: null }
  }

  async function update(id, values = {}) {
    const problem = validate(values, cfg, true)
    if (problem) return { data: null, error: problem }
    const row = pickAllowed(values, cfg)
    if (Object.keys(row).length === 0) return { data: null, error: 'Nothing to update.' }

    const { data, error } = await supabase.from(cfg.table).update(row).eq('id', id).select()
    if (error) return { data: null, error: errText(error) }
    if (!data || data.length === 0) {
      return { data: null, error: 'Not allowed, or the item was not found.' }
    }
    return { data: data[0], error: null }
  }

  return {
    create,
    list,
    getOne,
    getMine,
    markDone: (id) => setStatus(id, cfg.doneStatus),
    remove,
    update,
  }
}

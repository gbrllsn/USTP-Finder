// Owner: Trix.
import { supabase } from '../lib/supabaseClient'
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_SIZE } from '../lib/constants'

/** Returns null if the file is OK (or missing), or an error message string. */
export function validateImage(file) {
  if (!file) return null
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Image must be a JPG, PNG or WEBP file.'
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return 'Image must be 5MB or smaller.'
  }
  return null
}

/**
 * Uploads to the item-images bucket at userId/timestamp-filename.
 * Returns { url, error }. No file means { url: null, error: null }.
 */
export async function uploadItemImage(file) {
  if (!file) return { url: null, error: null }

  const invalid = validateImage(file)
  if (invalid) return { url: null, error: invalid }

  const {
    data: { session },
  } = await supabase.auth.getSession()
  if (!session) return { url: null, error: 'You must be logged in to upload.' }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const path = `${session.user.id}/${Date.now()}-${safeName}`

  const { error } = await supabase.storage
    .from('item-images')
    .upload(path, file, { contentType: file.type, upsert: false })
  if (error) return { url: null, error: error.message }

  const { data } = supabase.storage.from('item-images').getPublicUrl(path)
  return { url: data.publicUrl, error: null }
}

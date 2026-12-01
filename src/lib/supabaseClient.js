import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  console.error(
    'Missing Supabase keys. Create a .env.local file (see .env.example) and restart npm run dev.'
  )
}

// Placeholders keep the app from crashing before keys are added.
export const supabase = createClient(
  url || 'http://localhost:54321',
  key || 'missing-key'
)

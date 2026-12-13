import { createClient } from '@supabase/supabase-js'
import { DEMO_STORAGE_KEY, demoFetch, demoSession, isDemo } from './demo'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const demo = isDemo()
export const isConfigured = demo || Boolean(url && key)

if (demo) localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(demoSession()))

export const supabase = demo
  ? createClient('https://demo.deeplifeperformance.local', 'demo', {
      auth: { persistSession: true, autoRefreshToken: false, detectSessionInUrl: false, storageKey: DEMO_STORAGE_KEY },
      global: { fetch: demoFetch },
    })
  : isConfigured
    ? createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
    : null

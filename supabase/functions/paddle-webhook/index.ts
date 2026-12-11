// Paddle webhook: when a payment completes, record the purchase so weeks 2-12 unlock.
// Secrets (set by Vera in Supabase > Edge Functions > Secrets, never in the code):
//   PADDLE_WEBHOOK_SECRET  from Paddle > Developer tools > Notifications
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase automatically.
import { createClient } from 'npm:@supabase/supabase-js@2'

const enc = new TextEncoder()
async function hmacHex(secret: string, msg: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })
  const raw = await req.text()
  const header = req.headers.get('Paddle-Signature') ?? ''
  const parts = Object.fromEntries(header.split(';').map((p) => p.split('=') as [string, string]))
  const ts = parts.ts, h1 = parts.h1
  if (!ts || !h1 || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return new Response('Bad signature', { status: 401 })
  const expected = await hmacHex(Deno.env.get('PADDLE_WEBHOOK_SECRET')!, `${ts}:${raw}`)
  if (!safeEqual(expected, h1)) return new Response('Bad signature', { status: 401 })

  const event = JSON.parse(raw)
  if (event.event_type !== 'transaction.completed') return new Response('ignored')
  const t = event.data
  const email = String(t.custom_data?.email ?? '').toLowerCase()
  if (!email) return new Response('No email in custom_data', { status: 400 })

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: tpl } = await db.from('templates').select('id').eq('slug', t.custom_data?.programme ?? 'self-guided').single()
  const { data: prof } = await db.from('profiles').select('id').eq('email', email).maybeSingle()
  const { error } = await db.from('enrollments').upsert({
    email, template_id: tpl!.id, user_id: prof?.id ?? null, source: 'paddle', external_id: t.id,
    amount_cents: Number(t.details?.totals?.grand_total ?? 0), currency: t.currency_code,
  }, { onConflict: 'external_id' })
  if (error) return new Response('Database error', { status: 500 })
  return new Response('ok')
})

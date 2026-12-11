// Vera (facilitator) sends a message to everyone in one cohort, as a phone notification.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { pushTo } from '../_shared/push.ts'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  const user = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { cohort_id, title, body } = await req.json()
  const { data: ok } = await user.rpc('is_facilitator', { c: cohort_id })
  if (!ok) return Response.json({ error: 'not allowed' }, { status: 403, headers: cors })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: members } = await admin.from('memberships').select('user_id').eq('cohort_id', cohort_id).eq('role', 'participant')
  const { data: optedOut } = await admin.from('notification_settings').select('user_id').eq('programme', false)
  const off = new Set((optedOut ?? []).map((r) => r.user_id))
  const ids = (members ?? []).map((m) => m.user_id).filter((id) => !off.has(id))
  const sent = await pushTo(admin, ids, { title: String(title || 'Vera').slice(0, 60), body: String(body).slice(0, 180), url: '/' })
  return Response.json({ sent }, { headers: cors })
})

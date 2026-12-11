// Returns a short-lived Cloudflare Stream link for one week's video, only to people allowed to see it.
// Secrets (set by Vera in Supabase > Edge Functions > Secrets):
//   CF_ACCOUNT_ID, CF_STREAM_TOKEN (API token with Stream:Edit), CF_STREAM_CUSTOMER (the "customer-xxxx" code)
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type' }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  const auth = req.headers.get('Authorization') ?? ''
  const user = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
  const { cohort_step_id, technique } = await req.json()
  let uid: string | null = null
  if (technique) {
    // A breathing technique's teaching video.
    const { data: ok } = await user.rpc('can_watch_technique', { t: technique })
    if (!ok) return Response.json({ error: 'locked' }, { status: 403, headers: cors })
    const { data: v } = await user.from('breathing_videos').select('video_uid').eq('technique', technique).single()
    uid = v?.video_uid ?? null
  } else {
    // A self-guided week's video. Row-level security: the user only sees steps of their own cohort.
    const { data: step } = await user.from('cohort_steps').select('cohort_id, template_steps(week, video_uid)').eq('id', cohort_step_id).single()
    const ts = step?.template_steps as unknown as { week: number; video_uid: string | null } | undefined
    if (step && ts && ts.week > 1) {
      const { data: paid } = await user.rpc('has_paid', { c: step.cohort_id })
      if (!paid) return Response.json({ error: 'locked' }, { status: 403, headers: cors })
    }
    uid = ts?.video_uid ?? null
  }
  if (!uid) return Response.json({ error: 'no video' }, { status: 404, headers: cors })
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${Deno.env.get('CF_ACCOUNT_ID')}/stream/${uid}/token`, {
    method: 'POST', headers: { Authorization: `Bearer ${Deno.env.get('CF_STREAM_TOKEN')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 4 * 3600 }),
  })
  const j = await r.json()
  if (!j.success) return Response.json({ error: 'video service' }, { status: 502, headers: cors })
  return Response.json({ url: `https://${Deno.env.get('CF_STREAM_CUSTOMER')}.cloudflarestream.com/${j.result.token}/iframe` }, { headers: cors })
})

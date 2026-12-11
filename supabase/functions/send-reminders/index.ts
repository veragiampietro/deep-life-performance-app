// Runs every 15 minutes (Supabase > Integrations > Cron). Sends the daily breathing reminder
// to people whose chosen time has come and who have not practised yet today.
// Secret: CRON_SECRET (any long random text; the cron job sends it in the x-cron-secret header).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { pushTo } from '../_shared/push.ts'

const LINES = [
  'Five minutes for yourself. Your breath is waiting.',
  'A long exhale is the shortest way back to calm.',
  'Today’s practice: three minutes is enough. +30 points.',
  'Pressure is a skill. Train it with one calm breath.',
]

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return new Response('Forbidden', { status: 403 })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const { data: due } = await admin.rpc('due_daily_reminders')
  let sent = 0
  for (const d of (due ?? []) as { user_id: string; local_day: string }[]) {
    sent += await pushTo(admin, [d.user_id], { title: 'Time to breathe', body: LINES[Math.floor(Math.random() * LINES.length)], url: '/?tab=breathe' })
    await admin.from('notification_log').insert({ user_id: d.user_id, kind: 'daily', sent_on: d.local_day })
  }
  return Response.json({ due: due?.length ?? 0, sent })
})

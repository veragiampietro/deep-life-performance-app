import { useEffect, useState } from 'react'
import { db } from '../../lib/db'
import { currentSubscription, disablePush, enablePush, pushConfigured, pushSupported } from '../../lib/push'
import { Button, Card, Input, Muted } from '../../components/ui'

type S = { daily: boolean; daily_time: string; programme: boolean }

export default function Notifications({ userId }: { userId: string }) {
  const [on, setOn] = useState(false)
  const [s, setS] = useState<S>({ daily: true, daily_time: '08:00', programme: true })
  const [msg, setMsg] = useState('')
  useEffect(() => {
    currentSubscription().then((x) => setOn(Boolean(x)))
    db().from('notification_settings').select('daily, daily_time, programme').eq('user_id', userId).maybeSingle()
      .then(({ data }) => { if (data) setS({ ...data, daily_time: String(data.daily_time).slice(0, 5) } as S) })
  }, [userId])
  async function save(next: S) {
    setS(next)
    await db().from('notification_settings').upsert({ user_id: userId, ...next, tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
  }
  async function toggle() {
    setMsg('')
    if (on) { await disablePush(); setOn(false); return }
    const err = await enablePush(userId)
    if (err) setMsg(err); else { setOn(true); save(s) }
  }
  return (
    <Card title="Notifications">
      {!pushConfigured ? <Muted>Phone notifications arrive with the next update.</Muted> : (<>
        <div className="flex items-center justify-between gap-3">
          <span>{on ? 'On for this device' : 'Off for this device'}</span>
          <Button variant={on ? 'quiet' : 'primary'} onClick={toggle} disabled={!pushSupported && !msg}>{on ? 'Turn off' : 'Turn on'}</Button>
        </div>
        {msg && <p role="status" className="mt-2 text-sm text-muted">{msg}</p>}
        <label className="mt-4 flex min-h-11 items-center gap-3"><input type="checkbox" checked={s.daily} onChange={(e) => save({ ...s, daily: e.target.checked })} className="h-5 w-5 accent-[var(--color-navy)]" />Daily breathing reminder at
          <Input type="time" value={s.daily_time} onChange={(e) => save({ ...s, daily_time: e.target.value })} className="ml-auto w-32" aria-label="Reminder time" /></label>
        <label className="mt-2 flex min-h-11 items-center gap-3"><input type="checkbox" checked={s.programme} onChange={(e) => save({ ...s, programme: e.target.checked })} className="h-5 w-5 accent-[var(--color-navy)]" />Missions, sessions, new techniques and messages from Vera</label>
        <Muted>No reminder on days you have already practised.</Muted>
      </>)}
    </Card>
  )
}

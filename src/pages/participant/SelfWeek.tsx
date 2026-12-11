import { useEffect, useState } from 'react'
import { addDays, db, localDate, parseDate, weekOf, type Cohort, type CohortStep, type Mission } from '../../lib/db'
import { buy, paddleReady } from '../../lib/paddle'
import { Button, Card, Muted } from '../../components/ui'

const PHASE = (w: number) => (w <= 4 ? 'Calm' : w <= 8 ? 'Stretch' : 'Pressure')

export default function SelfWeek({ userId, email, cohort, steps, paid, onPaid }: { userId: string; email: string; cohort: Cohort; steps: CohortStep[]; paid: boolean; onPaid: () => void }) {
  const current = Math.max(1, Math.min(12, weekOf(cohort.start_date)))
  const [week, setWeek] = useState(current)
  const [mission, setMission] = useState<Mission | null>(null)
  const [days, setDays] = useState<Set<string>>(new Set())
  const [video, setVideo] = useState<string | null>(null)
  const [videoMsg, setVideoMsg] = useState('')
  const step = steps.find((s) => s.template_steps.week === week)
  const locked = week > 1 && !paid
  const future = week > current && weekOf(cohort.start_date) < week
  const start = step?.due_date ? parseDate(step.due_date) : null
  const weekDays = start ? Array.from({ length: 7 }, (_, i) => localDate(addDays(start, i))) : []

  async function load() {
    setVideo(null); setVideoMsg(''); setMission(null); setDays(new Set())
    if (locked || !step) return
    const { data } = await db().from('missions').select('id, round, text, status, proposed_by').eq('cohort_id', cohort.id).eq('round', week).maybeSingle()
    const m = data as Mission | null
    setMission(m)
    if (m) {
      const { data: d } = await db().from('mission_days').select('day').eq('user_id', userId).eq('mission_id', m.id)
      setDays(new Set((d ?? []).map((r: { day: string }) => r.day)))
    }
    if (!future) {
      const { data: v, error } = await db().functions.invoke('video-url', { body: { cohort_step_id: step.id } })
      if (error || !v?.url) setVideoMsg('Vera’s video for this week is on its way.')
      else setVideo(v.url)
    }
  }
  useEffect(() => { load() }, [week, paid, step?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  async function toggle(d: string) {
    if (!mission || d > localDate()) return
    if (days.has(d)) await db().from('mission_days').delete().match({ user_id: userId, mission_id: mission.id, day: d })
    else await db().from('mission_days').insert({ user_id: userId, mission_id: mission.id, day: d })
    load()
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-1 overflow-x-auto pb-1" role="group" aria-label="Choose a week">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((w) => (
          <button key={w} onClick={() => setWeek(w)} aria-pressed={week === w}
            className={`min-h-11 min-w-11 shrink-0 rounded-full text-sm ${week === w ? 'bg-navy text-ivory' : w > 1 && !paid ? 'text-muted opacity-60' : 'text-ink'}`}>{w}</button>
        ))}
      </div>
      <Card title={`Week ${week} · ${PHASE(week)}`}>
        {locked ? (<>
          <p>Weeks 2 to 12 are part of the full programme: 11 more videos, missions and check-ins.</p>
          <div className="mt-4">{paddleReady
            ? <Button onClick={() => buy(email, () => setTimeout(onPaid, 3000))}>Unlock all 12 weeks · CHF 149</Button>
            : <Muted>Payments open soon.</Muted>}</div>
        </>) : future ? (
          <Muted>This week opens on {start?.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}.</Muted>
        ) : (<>
          {video ? (
            <div className="relative mb-4 aspect-video overflow-hidden rounded-xl bg-navy">
              <iframe src={video} title={`Video, week ${week}`} allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full border-0" />
            </div>
          ) : <p className="mb-4 rounded-xl bg-sand p-4 text-sm text-muted">{videoMsg || 'Loading video…'}</p>}
          <h3 className="font-serif text-xl">This week’s mission</h3>
          <p className="mt-1">{mission?.text ?? '…'}</p>
          {weekDays.length > 0 && (<>
            <p className="mt-4 mb-2 text-sm text-muted">Tap each day you did it. {days.size} of 7.</p>
            <div className="grid grid-cols-7 gap-1">
              {weekDays.map((d) => (
                <button key={d} onClick={() => toggle(d)} disabled={d > localDate()} aria-pressed={days.has(d)}
                  className={`min-h-11 rounded-lg text-sm ${days.has(d) ? 'bg-accent text-ivory' : 'border border-line'} disabled:opacity-40`}>
                  {parseDate(d).toLocaleDateString('en-GB', { weekday: 'narrow' })}
                </button>
              ))}
            </div>
          </>)}
          <Muted>Breathe every day in the Breathe tab, and reflect on the week in your Journey on Sunday.</Muted>
        </>)}
      </Card>
    </div>
  )
}

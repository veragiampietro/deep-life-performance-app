import { useEffect, useRef, useState } from 'react'
import { db, localDate } from '../../lib/db'
import { TECHNIQUES, type Technique } from '../../lib/techniques'
import { Button, Card, Muted } from '../../components/ui'
import Dialog from '../../components/Dialog'

const DURATIONS = [3, 5, 10]

export default function Breathe({ userId, week, onLogged }: { userId: string; week: number; onLogged?: () => void }) {
  const open = TECHNIQUES.filter((t) => t.week <= Math.max(1, week))
  const [tech, setTech] = useState<Technique>(open[0])
  const [minutes, setMinutes] = useState(tech.minutes)
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState(-1)
  const [count, setCount] = useState(0)
  const [left, setLeft] = useState(minutes * 60)
  const [msg, setMsg] = useState('')
  const [video, setVideo] = useState<string | null | undefined>(undefined) // undefined = closed
  const timers = useRef<number[]>([])
  const startedAt = useRef(0)

  const clear = () => { timers.current.forEach((t) => clearTimeout(t)); timers.current = [] }
  useEffect(() => clear, [])
  useEffect(() => { if (!running) setLeft(minutes * 60) }, [minutes, running])

  function run(i: number) {
    if (i === 0 && Date.now() - startedAt.current >= minutes * 60000) { finish(true); return }
    const d = tech.phases[i][1]
    setPhase(i); setCount(d)
    for (let k = 1; k < d; k++) timers.current.push(window.setTimeout(() => setCount(d - k), k * 1000))
    timers.current.push(window.setTimeout(() => run((i + 1) % tech.phases.length), d * 1000))
  }
  function start() {
    setMsg(''); setRunning(true); startedAt.current = Date.now()
    const tick = () => { const l = minutes * 60 - (Date.now() - startedAt.current) / 1000; setLeft(Math.max(0, l)); if (l > 0) timers.current.push(window.setTimeout(tick, 1000)) }
    tick(); run(0)
  }
  async function finish(complete: boolean) {
    clear(); setRunning(false); setPhase(-1)
    const m = Math.round((Date.now() - startedAt.current) / 6000) / 10
    if (complete || m >= 3) {
      const { error } = await db().from('breathing_sessions').insert({ user_id: userId, exercise: tech.id, minutes: m, done_on: localDate() })
      setMsg(error ? 'Could not save this session. Check your connection.' : 'Well done. +30 points.')
      onLogged?.()
    } else setMsg('Stopped early. Practices of 3 minutes or more earn 30 points.')
  }
  async function learn() {
    setVideo(null)
    const { data, error } = await db().functions.invoke('video-url', { body: { technique: tech.id } })
    setVideo(error || !data?.url ? '' : data.url)
  }

  const cur = phase >= 0 ? tech.phases[phase] : null
  const mmss = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`
  const nextWeek = TECHNIQUES.find((t) => t.week > Math.max(1, week))
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <p className="text-center text-sm text-muted">{tech.name}</p>
        <div className="relative mx-auto aspect-square w-full max-w-xs">
          <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden>
            {[95, 75, 55].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="var(--color-line)" />)}
            <circle cx="100" cy="100" r="85" fill="var(--color-accent)" fillOpacity="0.18" stroke="var(--color-accent)" strokeWidth="1.5"
              style={{ transformOrigin: '100px 100px', transform: `scale(${cur ? cur[2] : 0.55})`, transition: `transform ${cur ? cur[1] : 1}s ease-in-out` }} />
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center" aria-live="polite">
            <p className="font-serif text-3xl">{cur ? cur[0] : 'Ready'}</p>
            <p className="text-muted">{cur ? count : `${minutes} minutes`}</p>
          </div>
        </div>
        {!running && (
          <div className="mt-2 flex justify-center gap-1" role="group" aria-label="Duration">
            {DURATIONS.map((d) => <button key={d} onClick={() => setMinutes(d)} aria-pressed={minutes === d} className={`min-h-11 rounded-full px-4 text-sm ${minutes === d ? 'bg-navy text-ivory' : 'text-muted'}`}>{d} min</button>)}
          </div>
        )}
        <div className="mt-3 flex items-center justify-center gap-3">
          {running ? <Button variant="quiet" onClick={() => finish(false)}>Stop · {mmss}</Button> : <Button onClick={start}>Start</Button>}
        </div>
        {msg && <p className="mt-3 text-center text-sm" role="status">{msg}</p>}
      </Card>

      <Card title="Breathing library">
        <ul className="flex flex-col divide-y divide-line">
          {TECHNIQUES.map((t) => {
            const locked = t.week > Math.max(1, week)
            return (
              <li key={t.id}>
                <button disabled={running || locked} onClick={() => { setTech(t); setMinutes(t.minutes); setMsg('') }} aria-pressed={tech.id === t.id}
                  className={`flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left ${locked ? 'opacity-50' : ''}`}>
                  <span><span className={`block ${tech.id === t.id ? 'font-semibold text-accent' : ''}`}>{t.name}</span><span className="block text-sm text-muted">{locked ? `Unlocks in week ${t.week}` : t.why}</span></span>
                  <span className="shrink-0 text-xs text-muted">{t.phases.map((p) => p[1]).join('·')}</span>
                </button>
              </li>
            )
          })}
        </ul>
        {nextWeek && <Muted>A new technique unlocks each week. Next: {nextWeek.name}.</Muted>}
      </Card>

      <Card title="How to do it">
        <p>{tech.how}</p>
        <div className="mt-3"><Button variant="quiet" onClick={learn}>Learn with Vera</Button></div>
        <p className="mt-3 text-xs text-muted">Breathe through the nose unless told otherwise, seated or lying down. Never practise breath holds in or near water on your own. Stop if you feel dizzy.</p>
      </Card>

      <Dialog open={video !== undefined} onClose={() => setVideo(undefined)}>
        <h2 className="mb-3 text-2xl">{tech.name} with Vera</h2>
        {video ? (
          <div className="relative aspect-video overflow-hidden rounded-xl bg-navy">
            <iframe src={video} title={`${tech.name} with Vera`} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full border-0" />
          </div>
        ) : <p className="text-muted">{video === null ? 'Loading…' : 'Vera’s video for this technique is coming soon.'}</p>}
        <div className="mt-4 flex justify-end"><Button variant="quiet" onClick={() => setVideo(undefined)}>Close</Button></div>
      </Dialog>
    </div>
  )
}

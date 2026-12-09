import { useEffect, useRef, useState } from 'react'
import { db, localDate } from '../../lib/db'
import { Button, Card, Muted } from '../../components/ui'

const PRESETS = [
  { id: 'daily', name: 'Daily guide', p: [4, 0, 8, 0], why: 'The freediver breathe-up: exhale twice as long as you inhale. Five minutes a day lowers your baseline stress.' },
  { id: 'box', name: 'Box', p: [4, 4, 4, 4], why: 'Equal sides, steady rhythm. For focus when your thoughts race before a decision.' },
  { id: 'before', name: 'Before pressure', p: [4, 2, 6, 0], why: 'Alert but calm. For the minutes before a presentation or a hard conversation.' },
]
const LABEL = ['Breathe in', 'Hold', 'Breathe out', 'Hold']
const MINUTES = 5

export default function Breathe({ userId, onLogged }: { userId: string; onLogged?: () => void }) {
  const [preset, setPreset] = useState(PRESETS[0])
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState(-1)
  const [count, setCount] = useState(0)
  const [left, setLeft] = useState(MINUTES * 60)
  const [msg, setMsg] = useState('')
  const timers = useRef<number[]>([])
  const startedAt = useRef(0)

  const clear = () => { timers.current.forEach((t) => clearTimeout(t)); timers.current = [] }
  useEffect(() => clear, [])

  function run(i: number) {
    const d = preset.p[i]
    if (Date.now() - startedAt.current >= MINUTES * 60000 && i === 0) { finish(true); return }
    if (!d) { run((i + 1) % 4); return }
    setPhase(i); setCount(d)
    for (let k = 1; k < d; k++) timers.current.push(window.setTimeout(() => setCount(d - k), k * 1000))
    timers.current.push(window.setTimeout(() => run((i + 1) % 4), d * 1000))
  }

  function start() {
    setMsg(''); setRunning(true); startedAt.current = Date.now()
    const tick = () => { const l = MINUTES * 60 - (Date.now() - startedAt.current) / 1000; setLeft(Math.max(0, l)); if (l > 0) timers.current.push(window.setTimeout(tick, 1000)) }
    tick(); run(0)
  }

  async function finish(complete: boolean) {
    clear(); setRunning(false); setPhase(-1); setLeft(MINUTES * 60)
    const minutes = Math.round((Date.now() - startedAt.current) / 6000) / 10
    if (complete || minutes >= 3) {
      const { error } = await db().from('breathing_sessions').insert({ user_id: userId, exercise: preset.id, minutes, done_on: localDate() })
      setMsg(error ? 'Could not save this session. Check your connection.' : 'Well done. Saved to your streak.')
      onLogged?.()
    } else setMsg('Stopped early. Sessions of 3 minutes or more count towards your streak.')
  }

  const scale = phase === 0 || phase === 1 ? 1 : 0.55
  const dur = phase >= 0 ? preset.p[phase] || 1 : 1
  const mmss = `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <div className="relative mx-auto aspect-square w-full max-w-xs">
          <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden>
            {[95, 75, 55].map((r) => <circle key={r} cx="100" cy="100" r={r} fill="none" stroke="#2A2A31" />)}
            <circle cx="100" cy="100" r="85" fill="#DE3F8C" fillOpacity="0.18" stroke="#DE3F8C" strokeWidth="1.5"
              style={{ transformOrigin: '100px 100px', transform: `scale(${scale})`, transition: `transform ${dur}s ease-in-out` }} />
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center" aria-live="polite">
            <p className="text-2xl font-semibold">{phase >= 0 ? LABEL[phase] : 'Ready'}</p>
            <p className="text-concrete">{phase >= 0 ? count : `${MINUTES} minutes`}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-center gap-3">
          {running ? <Button variant="quiet" onClick={() => finish(false)}>Stop · {mmss}</Button> : <Button onClick={start}>Start {MINUTES} minutes</Button>}
        </div>
        {msg && <p className="mt-3 text-center text-sm">{msg}</p>}
      </Card>
      <Card title="Choose a breath">
        <div className="mb-3 flex flex-wrap gap-2">
          {PRESETS.map((x) => (
            <button key={x.id} disabled={running} onClick={() => setPreset(x)} aria-pressed={preset.id === x.id}
              className={`min-h-11 rounded-lg border px-3 text-left text-sm ${preset.id === x.id ? 'border-deep-pink' : 'border-line'}`}>
              {x.name}<span className="block text-xs text-concrete">{x.p.filter((v, i) => v || i % 2 === 0).join(' · ')} s</span>
            </button>
          ))}
        </div>
        <Muted>{preset.why}</Muted>
        <p className="mt-3 text-xs text-concrete">Breathe through the nose, seated or lying down. Never practise breath holds in or near water on your own.</p>
      </Card>
    </div>
  )
}

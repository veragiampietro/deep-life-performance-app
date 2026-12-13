import { useEffect, useState } from 'react'
import { db, localDate, parseDate, type CohortStep } from '../../lib/db'
import { diveStage, type Wisdom } from '../../lib/wisdom'
import { GRADUATION_STEPS } from '../../lib/programme'
import { STEP_QUESTIONS } from '../../lib/questions'
import { Button, Card, Muted, TextArea } from '../../components/ui'
import Dialog from '../../components/Dialog'

type Refl = { cohort_step_id: string; answers: Record<string, unknown>; shared_with_facilitator: boolean }

export default function Journey({ userId, selfGuided = false, steps, done, onChange }: { userId: string; selfGuided?: boolean; steps: CohortStep[]; done: Set<string>; onChange: () => void }) {
  const [refls, setRefls] = useState<Record<string, Refl>>({})
  const [open, setOpen] = useState<CohortStep | null>(null)
  const [wise, setWise] = useState<{ i: number; reached: boolean } | null>(null)
  const [locked, setLocked] = useState<string>('')

  async function load() {
    const { data } = await db().from('reflections').select('cohort_step_id, answers, shared_with_facilitator').eq('user_id', userId)
    setRefls(Object.fromEntries(((data ?? []) as Refl[]).map((r) => [r.cohort_step_id, r])))
  }
  useEffect(() => { load() }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

  const n = steps.length
  const count = steps.filter((s) => done.has(s.id)).length
  const nextIdx = steps.findIndex((s) => !done.has(s.id))
  // In freediving, a safety diver meets you on the way up. Your buddy joins at the first in-person step of the ascent.
  const half = Math.ceil(n / 2)
  const asc = steps.findIndex((s, i) => i >= half && i < n - 1 && s.template_steps.kind === 'in_person')
  const buddyIdx = asc >= 0 ? asc : Math.max(half, n - 3) // the one step you can do now; -1 when all are done
  const today = localDate()
  const fmt = (d: string) => parseDate(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

  function tap(i: number) {
    const s = steps[i]
    if (done.has(s.id)) { setWise({ i, reached: false }); return }
    if (i !== nextIdx) { setLocked(`Complete “${steps[nextIdx]?.template_steps.title}” first. Each step you complete opens the next one.`); return }
    if (s.due_date && s.due_date > today) { setLocked(`This step opens on ${fmt(s.due_date)}. Until then, keep breathing every day.`); return }
    setOpen(s)
  }

  const TOP = 64, PX = 6.6, H = TOP + 100 * PX + 110
  const y = (depth: number) => TOP + depth * PX
  return (
    <div className="flex flex-col gap-5">
      <Card title="Your dive">
        <Muted>{count} of {n} steps. Dive to 100 metres, then come back up. The goal is not only to reach the bottom: it is to resurface, and be OK. Graduation at {GRADUATION_STEPS} steps.</Muted>
        <div className="relative -mx-2 mt-5 overflow-hidden rounded-2xl" style={{ height: H, background: 'linear-gradient(180deg, var(--color-mist) 0%, var(--color-accent) 38%, var(--color-navy) 88%)' }}>
          {/* light from the surface */}
          <div aria-hidden className="absolute inset-x-0 top-0 h-14 opacity-60" style={{ background: 'repeating-linear-gradient(100deg, transparent 0 18px, rgba(255,255,255,.35) 18px 20px)' }} />
          <p className="absolute left-1/2 top-3 -translate-x-1/2 text-xs font-semibold uppercase tracking-widest text-ink">Surface</p>
          {/* the line: down on the left, up on the right */}
          <div aria-hidden className="absolute w-0.5 bg-[#FAF8F5]/50" style={{ left: 'calc(50% - 15px)', top: 36, height: y(100) - 6 }} />
          <div aria-hidden className="absolute w-0.5 bg-[#FAF8F5]/50" style={{ left: 'calc(50% + 13px)', top: 36, height: y(100) - 6 }} />
          <div aria-hidden className="absolute h-2 rounded bg-[#FAF8F5]/80" style={{ left: 'calc(50% - 40px)', width: 80, top: y(100) + 30 }} />
          <p className="absolute left-1/2 -translate-x-1/2 text-xs font-semibold uppercase tracking-widest text-[#FAF8F5]" style={{ top: y(100) + 44 }}>Touchdown · 100 m</p>
          {steps.map((s, i) => {
            const st = diveStage(i, n), t = s.template_steps, isDone = done.has(s.id), isNext = i === nextIdx, light = st.depth < 22
            const txt = light ? 'text-ink' : 'text-[#FAF8F5]'
            return (
              <button key={s.id} onClick={() => tap(i)} aria-label={`${t.title}, ${st.depth} metres, ${isDone ? 'done' : isNext ? 'open now' : 'locked'}`}
                className={`absolute flex items-center gap-2 ${st.up ? 'flex-row' : 'flex-row-reverse text-right'}`}
                style={{ top: y(st.depth) - 18, ...(st.up ? { left: 'calc(50% - 4px)' } : { right: 'calc(50% - 2px)' }), width: 'calc(50% - 4px)' }}>
                <span className={`relative grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold ${isDone ? 'bg-[#FAF8F5] text-navy' : isNext ? 'bg-[#FAF8F5] text-navy ring-4 ring-[#FAF8F5]/40' : 'border border-[#FAF8F5]/60 bg-navy/30 text-[#FAF8F5]/80'}`}>
                  {isNext && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[#FAF8F5]/50" />}
                  <span className="relative">{isDone ? '✓' : isNext ? i + 1 : '🔒'}</span>
                </span>
                <span className={`min-w-0 leading-tight ${txt} ${!isDone && !isNext ? 'opacity-70' : ''}`}>
                  <span className="block text-[11px] opacity-80">{st.depth} m · W{t.week}{s.due_date ? ` · ${fmt(s.due_date)}` : ''}</span>
                  <span className={`block text-sm ${t.kind === 'in_person' || isNext ? 'font-semibold' : ''}`}>{t.title}</span>
                </span>
              </button>
            )
          })}
          {n > 2 && (() => {
            const st = diveStage(buddyIdx, n), met = done.has(steps[buddyIdx].id)
            return (
              <div aria-label="Your safety buddy meets you here" className="absolute flex items-center gap-1 text-[11px] font-semibold text-[#FAF8F5]"
                style={{ top: y(st.depth) + (met ? -64 : 30), left: 'calc(50% + 2px)', transition: 'top 1s ease' }}>
                <svg width="22" height="34" viewBox="-12 -6 24 50" aria-hidden><g fill="#FAF8F5"><circle cx="0" cy="0" r="5" /><path d="M-3 5 L3 5 L5 30 L1 30 L0 18 L-1 30 L-5 30 Z" /><path d="M-5 30 L-12 42 L-6 42 L-1 31 Z M5 30 L12 42 L6 42 L1 31 Z" /></g></svg>
                <span className="rounded-full bg-navy/60 px-2 py-0.5">{met ? 'Buddy with you' : 'Safety buddy'}</span>
              </div>
            )
          })()}
          <p className="absolute inset-x-0 bottom-3 text-center text-xs text-[#FAF8F5]/80">↓ going down on the left · coming up on the right ↑</p>
        </div>
        <Muted>30 days after the end: a follow-up, to see what stayed with you.</Muted>
      </Card>
      <Muted>Your reflections are private. Vera only sees one if you choose to share it. They are never shown to your company.</Muted>
      {open && <ReflectDialog key={open.id} selfGuided={selfGuided} step={open} userId={userId} existing={refls[open.id]} isDone={done.has(open.id)}
        onClose={() => setOpen(null)} onSaved={() => { const i = steps.indexOf(open); const was = done.has(open.id); setOpen(null); load(); onChange(); if (!was) setWise({ i, reached: true }) }} />}
      {wise && (() => {
        const s = steps[wise.i], st = diveStage(wise.i, n), last = wise.i === n - 1, nxt = steps[wise.i + 1]
        return (
          <Dialog open onClose={() => setWise(null)}>
            <div className="-m-5 mb-4 rounded-t-2xl px-5 pb-5 pt-6 text-[#FAF8F5]" style={{ background: 'linear-gradient(180deg, var(--color-accent), var(--color-navy))' }}>
              <p className="text-xs uppercase tracking-widest opacity-80">{last ? 'Surface' : st.touchdown ? 'Touchdown · 100 m' : `${st.up ? 'Coming up' : 'Going down'} · ${st.depth} m`}</p>
              <h2 className="mt-1 text-2xl">{wise.reached ? (last ? 'You resurfaced. You are OK.' : `You reached ${st.depth} m`) : s.template_steps.title}</h2>
            </div>
            <p className="font-serif text-2xl leading-snug">{st.wisdom.lesson}</p>
            <WisdomExample w={st.wisdom} depth={st.depth} />
            {wise.i === buddyIdx && <p className="mt-4 rounded-xl bg-page p-4 text-sm">Here your safety buddy swims down to meet you. From this depth to the surface you are not alone: you look out for each other, the way freedivers always do on the way up.</p>}
            {wise.reached && nxt && <p className="mt-4 text-sm">Next depth unlocked: <b>{nxt.template_steps.title}</b>.</p>}
            <div className="mt-5 flex justify-end gap-2">
              {!wise.reached && <Button variant="quiet" onClick={() => { setWise(null); setOpen(s) }}>See my reflection</Button>}
              <Button onClick={() => setWise(null)}>{wise.reached ? 'Continue' : 'Close'}</Button>
            </div>
          </Dialog>
        )
      })()}
      {locked && (
        <Dialog open onClose={() => setLocked('')}>
          <h2 className="mb-2 text-xl">Not yet</h2>
          <Muted>{locked}</Muted>
          <div className="mt-4 flex justify-end"><Button onClick={() => setLocked('')}>OK</Button></div>
        </Dialog>
      )}
    </div>
  )
}

function ReflectDialog({ selfGuided, step, userId, existing, isDone, onClose, onSaved }: { selfGuided: boolean; step: CohortStep; userId: string; existing?: Refl; isDone: boolean; onClose: () => void; onSaved: () => void }) {
  // Self-guided weeks reuse the corporate questions that need no in-person session.
  const pos = selfGuided ? [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15][step.template_steps.week - 1] : step.template_steps.position
  const Q = STEP_QUESTIONS[pos] ?? STEP_QUESTIONS[1]
  const a = (existing?.answers ?? {}) as { rate?: number; pick?: number; open?: string }
  const [rate, setRate] = useState<number | undefined>(a.rate)
  const [pick, setPick] = useState<number | undefined>(a.pick)
  const [open, setOpen] = useState(a.open ?? '')
  const [share, setShare] = useState(existing?.shared_with_facilitator ?? false)
  const [err, setErr] = useState('')

  async function save() {
    if (!rate || pick === undefined) { setErr('Answer the first two questions.'); return }
    const answers = { rate, pick, pick_text: Q.pick.options[pick], open: open.trim(), questions: Q }
    const { error } = await db().from('reflections').upsert({ user_id: userId, cohort_step_id: step.id, answers, shared_with_facilitator: share }, { onConflict: 'user_id,cohort_step_id' })
    if (error) { setErr('Could not save. Check your connection.'); return }
    if (!isDone) await db().from('step_progress').upsert({ user_id: userId, cohort_step_id: step.id }, { onConflict: 'user_id,cohort_step_id', ignoreDuplicates: true })
    onSaved()
  }
  return (
    <Dialog open onClose={onClose}>
      <p className="text-sm text-muted">Week {step.template_steps.week} · {step.template_steps.title}</p>
      <h2 className="mb-1 text-xl font-semibold">Look back</h2>
      <Muted>About a minute. There are no right answers, only honest ones.</Muted>
      <fieldset className="mt-5">
        <legend className="mb-2">{Q.rate}</legend>
        <div className="grid grid-cols-5 gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-pressed={rate === n} aria-label={`${n} of 5`} onClick={() => setRate(n)}
              className={`min-h-11 rounded-lg ${rate === n ? 'bg-navy text-[#FAF8F5]' : 'border border-line'}`}>{n}</button>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted"><span>Not at all</span><span>Completely</span></div>
      </fieldset>
      <fieldset className="mt-5">
        <legend className="mb-2">{Q.pick.q}</legend>
        {Q.pick.options.map((t, i) => (
          <button key={i} type="button" onClick={() => setPick(i)} aria-pressed={pick === i}
            className={`mb-1 block min-h-11 w-full rounded-lg px-3 text-left ${pick === i ? 'border border-accent' : 'border border-line'}`}>{t}</button>
        ))}
      </fieldset>
      <label className="mt-5 block" htmlFor="open">{Q.open}</label>
      <TextArea id="open" value={open} onChange={(e) => setOpen(e.target.value)} maxLength={1000} />
      <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="h-5 w-5 accent-[#1F3345]" />Share this reflection with Vera</label>
      {err && <p role="alert" className="mt-2 text-sm text-alert">{err}</p>}
      <div className="mt-4 flex justify-end gap-2"><Button variant="quiet" onClick={onClose}>Later</Button><Button onClick={save}>{isDone ? 'Save' : 'Save and mark done'}</Button></div>
    </Dialog>
  )
}

function WisdomExample({ w, depth }: { w: Wisdom; depth: number }) {
  const url = w.video?.startsWith('https://') ? w.video : null
  return (
    <figure className="mt-5 overflow-hidden rounded-xl bg-page">
      {url ? <iframe src={url} title="Video" allow="autoplay; fullscreen" className="aspect-video w-full" />
        : w.image ? <img src={w.image} alt="" className="aspect-video w-full object-cover" />
        : <DepthArt depth={depth} />}
      <figcaption className="p-4">
        <p className="text-xs uppercase tracking-widest text-muted">{w.example.kind === 'story' ? 'A true story' : 'Wisdom'}</p>
        <p className="mt-1">{w.example.text}</p>
        <p className="mt-1 text-sm text-muted">{w.example.who}</p>
      </figcaption>
    </figure>
  )
}

/** A quiet picture of the water at this depth: light rays near the surface, darker and still further down. */
function DepthArt({ depth }: { depth: number }) {
  const k = depth / 100
  const top = k < 0.3 ? 'var(--color-mist)' : 'var(--color-accent)'
  return (
    <svg viewBox="0 0 320 140" className="block aspect-[16/7] w-full" aria-hidden>
      <defs>
        <linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor="var(--color-navy)" stopOpacity={0.55 + k * 0.45} /></linearGradient>
      </defs>
      <rect width="320" height="140" fill="url(#w)" />
      {[40, 110, 190, 260].map((x, i) => <path key={i} d={`M${x} 0 L${x + 30} 0 L${x - 20 + i * 8} 140 L${x - 40 + i * 8} 140 Z`} fill="#fff" opacity={0.14 * (1 - k)} />)}
      <line x1="160" y1="0" x2="160" y2="140" stroke="#FAF8F5" strokeOpacity="0.6" strokeWidth="1.5" />
      {[[150, 110, 3], [146, 88, 2], [152, 66, 2.5], [148, 44, 1.5]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#FAF8F5" strokeOpacity="0.7" />)}
      <g transform={`translate(172 ${30 + k * 70})`} fill="#FAF8F5" opacity="0.9">
        <circle cx="0" cy="0" r="5" /><path d="M-3 5 L3 5 L5 30 L1 30 L0 18 L-1 30 L-5 30 Z" /><path d="M-5 30 L-12 42 L-6 42 L-1 31 Z M5 30 L12 42 L6 42 L1 31 Z" />
      </g>
      <text x="16" y="128" fill="#FAF8F5" fontSize="12" fontFamily="Manrope Variable, sans-serif">{depth === 0 ? 'Surface' : `${depth} m`}</text>
    </svg>
  )
}

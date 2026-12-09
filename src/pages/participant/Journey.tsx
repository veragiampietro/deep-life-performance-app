import { useEffect, useState } from 'react'
import { db, parseDate, type CohortStep } from '../../lib/db'
import { GRADUATION_STEPS } from '../../lib/programme'
import { FIRST_INSTINCT, REFLECTION_STATEMENTS } from '../../lib/questions'
import { Button, Card, Muted, TextArea } from '../../components/ui'
import Dialog from '../../components/Dialog'

type Refl = { cohort_step_id: string; answers: Record<string, unknown>; shared_with_facilitator: boolean }

export default function Journey({ userId, steps, done, onChange }: { userId: string; steps: CohortStep[]; done: Set<string>; onChange: () => void }) {
  const [refls, setRefls] = useState<Record<string, Refl>>({})
  const [open, setOpen] = useState<CohortStep | null>(null)

  async function load() {
    const { data } = await db().from('reflections').select('cohort_step_id, answers, shared_with_facilitator').eq('user_id', userId)
    setRefls(Object.fromEntries(((data ?? []) as Refl[]).map((r) => [r.cohort_step_id, r])))
  }
  useEffect(() => { load() }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

  const count = steps.filter((s) => done.has(s.id)).length
  return (
    <div className="flex flex-col gap-5">
      <Card title="Your dive line">
        <Muted>{count} of {steps.length} steps. Reach {GRADUATION_STEPS} to graduate. Tap a step to reflect on it and mark it done.</Muted>
        <ol className="relative mt-5 ml-3 border-l border-line pl-6">
          <li className="mb-4 -ml-[33px] flex items-center gap-3 text-sm text-concrete"><span aria-hidden className="block h-4 w-4 rounded-full border-2 border-bone bg-black" />Surface</li>
          {steps.map((s) => {
            const t = s.template_steps, isDone = done.has(s.id), big = t.kind === 'in_person'
            return (
              <li key={s.id} className="relative mb-2">
                <span aria-hidden className={`absolute top-4 rounded-full ${big ? '-left-[33px] h-4 w-4' : '-left-[31px] h-3 w-3'} ${isDone ? 'bg-deep-pink' : big ? 'bg-bone' : 'border border-concrete bg-graphite'}`} />
                <button onClick={() => setOpen(s)} className="w-full rounded-lg px-2 py-2 text-left hover:bg-black/40">
                  <span className="block text-xs text-concrete">Week {t.week}{s.due_date ? ` · ${parseDate(s.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}{t.position === GRADUATION_STEPS ? ' · graduation depth' : ''}</span>
                  <span className={`block ${big ? 'font-semibold' : ''}`}>{t.title} {isDone && <span className="text-sm text-deep-pink">· done</span>}</span>
                  <span className="block text-sm text-concrete">{t.detail}</span>
                </button>
              </li>
            )
          })}
          <li className="-ml-[35px] mt-2 flex items-center gap-3 text-sm text-concrete"><span aria-hidden className="block h-3 w-5 bg-concrete" />30 days later: follow-up</li>
        </ol>
      </Card>
      <Muted>Your reflections are private. Vera only sees one if you choose to share it. They are never shown to your company.</Muted>
      {open && <ReflectDialog key={open.id} step={open} userId={userId} existing={refls[open.id]} isDone={done.has(open.id)}
        onClose={() => setOpen(null)} onSaved={() => { setOpen(null); load(); onChange() }} />}
    </div>
  )
}

function ReflectDialog({ step, userId, existing, isDone, onClose, onSaved }: { step: CohortStep; userId: string; existing?: Refl; isDone: boolean; onClose: () => void; onSaved: () => void }) {
  const a = (existing?.answers ?? {}) as { likert?: number[]; instinct?: number; next?: string }
  const [likert, setLikert] = useState<(number | undefined)[]>(a.likert ?? [])
  const [instinct, setInstinct] = useState<number | undefined>(a.instinct)
  const [next, setNext] = useState(a.next ?? '')
  const [share, setShare] = useState(existing?.shared_with_facilitator ?? false)
  const [err, setErr] = useState('')
  const complete = REFLECTION_STATEMENTS.every((_, i) => likert[i]) && instinct !== undefined

  async function save() {
    if (!complete) { setErr('Answer the five statements and your first instinct.'); return }
    const { error } = await db().from('reflections').upsert({ user_id: userId, cohort_step_id: step.id, answers: { likert, instinct, next }, shared_with_facilitator: share }, { onConflict: 'user_id,cohort_step_id' })
    if (error) { setErr('Could not save. Check your connection.'); return }
    if (!isDone) await db().from('step_progress').upsert({ user_id: userId, cohort_step_id: step.id }, { onConflict: 'user_id,cohort_step_id', ignoreDuplicates: true })
    onSaved()
  }
  return (
    <Dialog open onClose={onClose}>
      <p className="text-sm text-concrete">Week {step.template_steps.week} · {step.template_steps.title}</p>
      <h2 className="mb-1 text-xl font-semibold">The turning point</h2>
      <Muted>About 90 seconds. Think of what just happened.</Muted>
      {REFLECTION_STATEMENTS.map((q, i) => (
        <fieldset key={i} className="mt-4">
          <legend className="mb-2">{i + 1}. {q}</legend>
          <div className="grid grid-cols-5 gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-pressed={likert[i] === n} aria-label={`${n} of 5`}
                onClick={() => setLikert((l) => { const c = [...l]; c[i] = n; return c })}
                className={`min-h-11 rounded-lg ${likert[i] === n ? 'bg-deep-pink' : 'border border-line'}`}>{n}</button>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-xs text-concrete"><span>Disagree</span><span>Agree</span></div>
        </fieldset>
      ))}
      <fieldset className="mt-5">
        <legend className="mb-2 font-semibold">What was your first instinct when the situation changed?</legend>
        {FIRST_INSTINCT.map((t, i) => (
          <button key={i} type="button" onClick={() => setInstinct(i)} aria-pressed={instinct === i}
            className={`mb-1 block min-h-11 w-full rounded-lg px-3 text-left ${instinct === i ? 'border border-deep-pink' : 'border border-line'}`}>{t}</button>
        ))}
      </fieldset>
      <label className="mt-5 block font-semibold" htmlFor="nxt">What would you do differently next time?</label>
      <TextArea id="nxt" value={next} onChange={(e) => setNext(e.target.value)} maxLength={1000} />
      <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" checked={share} onChange={(e) => setShare(e.target.checked)} className="h-5 w-5 accent-[#DE3F8C]" />Share this reflection with Vera</label>
      {err && <p role="alert" className="mt-2 text-sm text-signal-pink">{err}</p>}
      <div className="mt-4 flex justify-end gap-2"><Button variant="quiet" onClick={onClose}>Later</Button><Button onClick={save}>{isDone ? 'Save' : 'Save and mark done'}</Button></div>
    </Dialog>
  )
}

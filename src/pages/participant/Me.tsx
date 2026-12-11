import { useEffect, useState } from 'react'
import { addDays, db, localDate, parseDate, type Cohort, type CohortStep } from '../../lib/db'
import { GRADUATION_STEPS, SKILLS } from '../../lib/programme'
import { SAT_TEXT } from '../../lib/satisfaction'
import Certificate from './Certificate'
import Dialog from '../../components/Dialog'
import MakeItYours from './MakeItYours'
import Notifications from './Notifications'
import { SKILL_PROMPTS } from '../../lib/questions'
import { currentAssessment, KIND_LABEL, type AssessmentKind } from '../../lib/assessment'
import { Button, Card, Input, Muted, TextArea } from '../../components/ui'

type Assessment = { kind: AssessmentKind; scores: Record<string, number> }
const ORDER: AssessmentKind[] = ['start', 'mid', 'final', 'follow_up']

type Sat = { overall: number; recommend: number; answers: Record<string, string>; review: string | null; review_consent: boolean; review_name: string | null }

export default function Me({ userId, cohort, steps, done: doneSteps }: { userId: string; cohort: Cohort; steps: CohortStep[]; done: Set<string> }) {
  const cohortId = cohort.id, startDate = cohort.start_date
  const [hide, setHide] = useState(false)
  const [nick, setNick] = useState('')
  const [cert, setCert] = useState(false)
  const [sat, setSat] = useState<Partial<Sat>>({ answers: {} })
  const [satSaved, setSatSaved] = useState(false)
  const [satMsg, setSatMsg] = useState('')
  const stepCount = steps.filter((s) => doneSteps.has(s.id)).length
  const last = steps[steps.length - 1]?.due_date
  const satOpen = last ? localDate() >= localDate(addDays(parseDate(last), 7)) : false
  const [name, setName] = useState('')
  const [savedName, setSavedName] = useState('')
  const [list, setList] = useState<Assessment[]>([])
  const [draft, setDraft] = useState<Record<string, number>>({})
  const [msg, setMsg] = useState('')
  const open = currentAssessment(startDate)

  async function load() {
    const [{ data: p }, { data: a }, { data: st }] = await Promise.all([
      db().from('profiles').select('full_name, hide_from_ranking, display_name').eq('id', userId).single(),
      db().from('assessments').select('kind, scores').eq('user_id', userId).eq('cohort_id', cohortId),
      db().from('satisfaction').select('overall, recommend, answers, review, review_consent, review_name').eq('user_id', userId).eq('cohort_id', cohortId).maybeSingle(),
    ])
    setName(p?.full_name ?? ''); setSavedName(p?.full_name ?? ''); setHide(Boolean(p?.hide_from_ranking)); setNick(p?.display_name ?? '')
    if (st) { setSat(st as Sat); setSatSaved(true) }
    const as = (a ?? []) as Assessment[]
    setList(as)
    setDraft(as.find((x) => x.kind === open)?.scores ?? {})
  }
  useEffect(() => { load() }, [userId, cohortId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function saveName() {
    await db().from('profiles').update({ full_name: name.trim() || null }).eq('id', userId)
    setSavedName(name.trim())
  }
  async function saveAssessment() {
    if (!open || SKILLS.some((s) => !draft[s])) { setMsg('Rate all six skills first.'); return }
    const { error } = await db().from('assessments').upsert({ user_id: userId, cohort_id: cohortId, kind: open, scores: draft }, { onConflict: 'user_id,cohort_id,kind' })
    setMsg(error ? 'Could not save. Check your connection.' : 'Saved.')
    load()
  }
  async function toggleHide(v: boolean) { setHide(v); await db().from('profiles').update({ hide_from_ranking: v }).eq('id', userId) }
  async function saveSat() {
    if (!sat.overall || sat.recommend === undefined) { setSatMsg('Answer the two rating questions first.'); return }
    const { error } = await db().from('satisfaction').upsert({ user_id: userId, cohort_id: cohortId, overall: sat.overall, recommend: sat.recommend,
      answers: sat.answers ?? {}, review: sat.review?.trim() || null, review_consent: Boolean(sat.review_consent && sat.review?.trim()), review_name: sat.review_name?.trim() || null },
      { onConflict: 'user_id,cohort_id' })
    if (!error) setSatSaved(true)
    setSatMsg(error ? 'Could not save. Check your connection.' : 'Thank you. Your feedback is saved.')
  }

  const done = ORDER.filter((k) => list.some((a) => a.kind === k))
  return (
    <div className="flex flex-col gap-5">
      <MakeItYours key={nick} userId={userId} displayName={nick} onName={setNick} />
      <Notifications userId={userId} />
      <Card title="Your name">
        <div className="flex gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label="Your name" placeholder="First and last name" />
          <Button variant="quiet" onClick={saveName} disabled={name.trim() === savedName}>Save</Button>
        </div>
        <Muted>Shown to Vera and, on the cohort feed, to your group.</Muted>
      </Card>

      <Card title={open ? `Six skills: ${KIND_LABEL[open]} check` : 'Six skills'}>
        {!open ? <Muted>Your first self-assessment opens one week before the programme starts.</Muted> : (<>
          <Muted>Rate each statement from 1 (not at all) to 10 (fully). Only you and Vera see your answers. Your company only ever sees group averages.</Muted>
          {SKILLS.map((s) => (
            <fieldset key={s} className="mt-4">
              <legend className="font-semibold">{s}</legend>
              <p className="mb-2 text-sm text-muted">{SKILL_PROMPTS[s]}</p>
              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" aria-pressed={draft[s] === n} aria-label={`${s}: ${n} of 10`}
                    onClick={() => setDraft((d) => ({ ...d, [s]: n }))}
                    className={`min-h-11 rounded-md text-sm ${draft[s] === n ? 'bg-navy text-ivory' : 'border border-line'}`}>{n}</button>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="mt-4 flex items-center justify-end gap-3">{msg && <span role="status" className="text-sm text-muted">{msg}</span>}<Button onClick={saveAssessment}>Save</Button></div>
        </>)}
        {done.length > 0 && (
          <table className="mt-6 w-full text-sm">
            <caption className="mb-2 text-left text-muted">Your scores so far</caption>
            <thead><tr className="text-muted"><th className="py-1 text-left font-normal">Skill</th>{done.map((k) => <th key={k} className="py-1 text-right font-normal">{KIND_LABEL[k]}</th>)}</tr></thead>
            <tbody>{SKILLS.map((s) => (
              <tr key={s} className="border-t border-line"><td className="py-2">{s}</td>{done.map((k) => <td key={k} className="py-2 text-right tabular-nums">{list.find((a) => a.kind === k)?.scores[s] ?? ''}</td>)}</tr>
            ))}</tbody>
          </table>
        )}
      </Card>

      <Card title="Certificate">
        {stepCount >= GRADUATION_STEPS ? (<>
          <Muted>You reached graduation depth: {stepCount} of {steps.length} steps.</Muted>
          <div className="mt-3"><Button onClick={() => setCert(true)}>Open my certificate</Button></div>
        </>) : <Muted>{stepCount} of {GRADUATION_STEPS} steps needed. Your certificate unlocks at graduation depth.</Muted>}
      </Card>
      <Dialog open={cert} onClose={() => setCert(false)}>
        <Certificate name={savedName || 'Participant'} cohort={cohort.name} steps={stepCount} date={new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} />
        <div className="mt-4 flex justify-end gap-2"><Button variant="quiet" onClick={() => setCert(false)}>Close</Button><Button onClick={() => window.print()}>Save as PDF</Button></div>
        {!savedName && <p className="mt-2 text-sm text-muted">Add your name above so it appears on the certificate.</p>}
      </Dialog>

      {satOpen && (
        <Card title={satSaved ? 'Your feedback (thank you)' : 'How was the programme?'}>
          <Muted>Vera reads every answer. Your company only sees group averages, and only when at least 5 people answered.</Muted>
          <fieldset className="mt-4"><legend className="mb-2">Overall, how satisfied are you? (1 to 10)</legend>
            <div className="grid grid-cols-10 gap-1">{Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" aria-pressed={sat.overall === n} onClick={() => setSat((x) => ({ ...x, overall: n }))} className={`min-h-11 rounded-md text-sm ${sat.overall === n ? 'bg-navy text-ivory' : 'border border-line'}`}>{n}</button>
            ))}</div>
          </fieldset>
          <fieldset className="mt-4"><legend className="mb-2">How likely are you to recommend it to a colleague? (0 to 10)</legend>
            <div className="grid grid-cols-11 gap-1">{Array.from({ length: 11 }, (_, i) => i).map((n) => (
              <button key={n} type="button" aria-pressed={sat.recommend === n} onClick={() => setSat((x) => ({ ...x, recommend: n }))} className={`min-h-11 rounded-md text-sm ${sat.recommend === n ? 'bg-navy text-ivory' : 'border border-line'}`}>{n}</button>
            ))}</div>
          </fieldset>
          {SAT_TEXT.map((t) => (
            <label key={t.key} className="mt-4 block">{t.q}
              <TextArea value={sat.answers?.[t.key] ?? ''} maxLength={1000} onChange={(e) => setSat((x) => ({ ...x, answers: { ...x.answers, [t.key]: e.target.value } }))} />
            </label>
          ))}
          <label className="mt-5 block font-semibold">Would you write a short review?
            <TextArea value={sat.review ?? ''} maxLength={1500} onChange={(e) => setSat((x) => ({ ...x, review: e.target.value }))} placeholder="A few sentences about your experience" />
          </label>
          <label className="mt-3 flex min-h-11 items-start gap-3"><input type="checkbox" checked={Boolean(sat.review_consent)} onChange={(e) => setSat((x) => ({ ...x, review_consent: e.target.checked }))} className="mt-1 h-5 w-5 accent-[#1F3345]" />Vera may publish my review on her website and in her materials.</label>
          {sat.review_consent && <Input className="mt-2" value={sat.review_name ?? ''} onChange={(e) => setSat((x) => ({ ...x, review_name: e.target.value }))} maxLength={80} placeholder="Sign it as, e.g. Anna M., Team Lead" aria-label="Sign the review as" />}
          <div className="mt-4 flex items-center justify-end gap-3">{satMsg && <span role="status" className="text-sm text-muted">{satMsg}</span>}<Button onClick={saveSat}>{satSaved ? 'Update' : 'Send'}</Button></div>
        </Card>
      )}

      <Card title="Ranking">
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={!hide} onChange={(e) => toggleHide(!e.target.checked)} className="h-5 w-5 accent-[#1F3345]" />Show me in the group ranking</label>
        <Muted>Rankings show your avatar and your ranking name (or first name and initial) with your points. Your company never sees them.</Muted>
      </Card>
    </div>
  )
}

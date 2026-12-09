import { useEffect, useState } from 'react'
import { db, type Post } from '../../lib/db'
import { SKILLS } from '../../lib/programme'
import { SKILL_PROMPTS } from '../../lib/questions'
import { currentAssessment, KIND_LABEL, type AssessmentKind } from '../../lib/assessment'
import { Button, Card, Empty, Input, Muted, TextArea } from '../../components/ui'

type Assessment = { kind: AssessmentKind; scores: Record<string, number> }
const ORDER: AssessmentKind[] = ['start', 'mid', 'final', 'follow_up']

export default function Me({ userId, cohortId, startDate }: { userId: string; cohortId: string; startDate: string }) {
  const [name, setName] = useState('')
  const [savedName, setSavedName] = useState('')
  const [list, setList] = useState<Assessment[]>([])
  const [draft, setDraft] = useState<Record<string, number>>({})
  const [posts, setPosts] = useState<Post[]>([])
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const open = currentAssessment(startDate)

  async function load() {
    const [{ data: p }, { data: a }, { data: f }] = await Promise.all([
      db().from('profiles').select('full_name').eq('id', userId).single(),
      db().from('assessments').select('kind, scores').eq('user_id', userId).eq('cohort_id', cohortId),
      db().from('posts').select('id, kind, body, created_at, author_id, profiles(full_name)').eq('cohort_id', cohortId).eq('kind', 'feed').order('created_at', { ascending: false }).limit(50),
    ])
    setName(p?.full_name ?? ''); setSavedName(p?.full_name ?? '')
    const as = (a ?? []) as Assessment[]
    setList(as)
    setDraft(as.find((x) => x.kind === open)?.scores ?? {})
    setPosts((f ?? []) as unknown as Post[])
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
  async function post() {
    if (!text.trim()) return
    await db().from('posts').insert({ cohort_id: cohortId, author_id: userId, kind: 'feed', body: text.trim() })
    setText(''); load()
  }
  async function remove(id: string) { await db().from('posts').delete().eq('id', id); load() }

  const done = ORDER.filter((k) => list.some((a) => a.kind === k))
  return (
    <div className="flex flex-col gap-5">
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
              <p className="mb-2 text-sm text-concrete">{SKILL_PROMPTS[s]}</p>
              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" aria-pressed={draft[s] === n} aria-label={`${s}: ${n} of 10`}
                    onClick={() => setDraft((d) => ({ ...d, [s]: n }))}
                    className={`min-h-11 rounded-md text-sm ${draft[s] === n ? 'bg-deep-pink' : 'border border-line'}`}>{n}</button>
                ))}
              </div>
            </fieldset>
          ))}
          <div className="mt-4 flex items-center justify-end gap-3">{msg && <span role="status" className="text-sm text-concrete">{msg}</span>}<Button onClick={saveAssessment}>Save</Button></div>
        </>)}
        {done.length > 0 && (
          <table className="mt-6 w-full text-sm">
            <caption className="mb-2 text-left text-concrete">Your scores so far</caption>
            <thead><tr className="text-concrete"><th className="py-1 text-left font-normal">Skill</th>{done.map((k) => <th key={k} className="py-1 text-right font-normal">{KIND_LABEL[k]}</th>)}</tr></thead>
            <tbody>{SKILLS.map((s) => (
              <tr key={s} className="border-t border-line"><td className="py-2">{s}</td>{done.map((k) => <td key={k} className="py-2 text-right tabular-nums">{list.find((a) => a.kind === k)?.scores[s] ?? ''}</td>)}</tr>
            ))}</tbody>
          </table>
        )}
      </Card>

      <Card title="Cohort feed">
        <TextArea value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Share something with your group" aria-label="New post" />
        <div className="mt-2 flex justify-end"><Button onClick={post} disabled={!text.trim()}>Post</Button></div>
        {posts.length === 0 ? <Empty>No posts yet.</Empty> : (
          <ul className="mt-4 flex flex-col divide-y divide-line">
            {posts.map((p) => (
              <li key={p.id} className="py-3">
                <p className="text-sm text-concrete">{p.profiles?.full_name ?? 'A participant'} · {new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
                <p className="whitespace-pre-line">{p.body}</p>
                {p.author_id === userId && <button onClick={() => remove(p.id)} className="min-h-11 text-sm text-concrete underline">Delete</button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

import { useEffect, useState, type FormEvent } from 'react'
import { addDays, db, localDate, missionRounds, parseDate, type CohortStep, type Mission } from '../../lib/db'
import { Button, Card, Empty, Input, Muted } from '../../components/ui'

export default function Missions({ userId, cohortId, steps }: { userId: string; cohortId: string; steps: CohortStep[] }) {
  const { current, next, missionSteps } = missionRounds(steps)
  const [missions, setMissions] = useState<Mission[]>([])
  const [totals, setTotals] = useState<Record<string, number>>({})
  const [myVote, setMyVote] = useState<string | null>(null)
  const [days, setDays] = useState<Set<string>>(new Set())
  const [proposal, setProposal] = useState('')
  const [personal, setPersonal] = useState('')
  const [busy, setBusy] = useState(false)

  const active = missions.find((m) => m.round === current && (m.status === 'chosen' || (current === 6 && m.proposed_by === userId)))
  const step = missionSteps.find((_, i) => i + 1 === current)
  const weekStart = step?.due_date ? parseDate(step.due_date) : null
  const weekDays = weekStart ? Array.from({ length: 7 }, (_, i) => localDate(addDays(weekStart, i))) : []

  async function load() {
    const { data } = await db().from('missions').select('id, round, text, status, proposed_by').eq('cohort_id', cohortId).order('created_at')
    const ms = (data ?? []) as Mission[]
    setMissions(ms)
    if (next) {
      const { data: t } = await db().rpc('mission_vote_totals', { c: cohortId, r: next })
      setTotals(Object.fromEntries(((t ?? []) as { mission_id: string; votes: number }[]).map((x) => [x.mission_id, Number(x.votes)])))
      const { data: v } = await db().from('votes').select('mission_id').eq('user_id', userId).eq('cohort_id', cohortId).eq('round', next).maybeSingle()
      setMyVote(v?.mission_id ?? null)
    }
    const act = ms.find((m) => m.round === current && (m.status === 'chosen' || (current === 6 && m.proposed_by === userId)))
    if (act) {
      const { data: d } = await db().from('mission_days').select('day').eq('user_id', userId).eq('mission_id', act.id)
      setDays(new Set((d ?? []).map((r: { day: string }) => r.day)))
    }
  }
  useEffect(() => { load() }, [cohortId, current, next]) // eslint-disable-line react-hooks/exhaustive-deps

  async function toggleDay(day: string) {
    if (!active || day > localDate()) return
    if (days.has(day)) await db().from('mission_days').delete().match({ user_id: userId, mission_id: active.id, day })
    else await db().from('mission_days').insert({ user_id: userId, mission_id: active.id, day })
    load()
  }
  async function vote(missionId: string) {
    if (!next) return
    setBusy(true)
    await db().from('votes').delete().match({ user_id: userId, cohort_id: cohortId, round: next })
    if (myVote !== missionId) await db().from('votes').insert({ mission_id: missionId, cohort_id: cohortId, round: next, user_id: userId })
    setBusy(false); load()
  }
  async function propose(e: FormEvent) {
    e.preventDefault()
    if (!next || proposal.trim().length < 3) return
    await db().from('missions').insert({ cohort_id: cohortId, round: next, text: proposal.trim(), proposed_by: userId })
    setProposal(''); load()
  }
  async function savePersonal(e: FormEvent) {
    e.preventDefault()
    if (personal.trim().length < 3) return
    await db().from('missions').insert({ cohort_id: cohortId, round: 6, text: personal.trim(), proposed_by: userId })
    setPersonal(''); load()
  }

  const proposals = next ? missions.filter((m) => m.round === next && m.status === 'proposed') : []
  return (
    <div className="flex flex-col gap-5">
      <Card title={current ? `Mission ${current}${current === 6 ? ': your personal mission' : ''}` : 'Missions'}>
        {current === 0 && <Muted>Your first mission starts in week 3. Vera will set it.</Muted>}
        {current > 0 && current < 6 && !active && <Muted>Vera hasn't announced this mission yet. Check back soon.</Muted>}
        {current === 6 && !active && (
          <form onSubmit={savePersonal} className="flex flex-col gap-2">
            <Muted>Choose one thing outside your comfort zone that you will do every day this week.</Muted>
            <Input value={personal} onChange={(e) => setPersonal(e.target.value)} maxLength={280} placeholder="My mission is…" aria-label="Your personal mission" />
            <Button>Save my mission</Button>
          </form>
        )}
        {active && (
          <>
            <p className="text-lg">{active.text}</p>
            {weekDays.length > 0 && (
              <>
                <p className="mt-4 mb-2 text-sm text-concrete">Tap each day you did it. {days.size} of 7.</p>
                <div className="grid grid-cols-7 gap-1">
                  {weekDays.map((d) => {
                    const on = days.has(d), future = d > localDate()
                    return (
                      <button key={d} onClick={() => toggleDay(d)} disabled={future} aria-pressed={on}
                        className={`min-h-11 rounded-lg text-sm ${on ? 'bg-deep-pink text-bone' : 'border border-line'} disabled:opacity-40`}>
                        {parseDate(d).toLocaleDateString('en-GB', { weekday: 'narrow' })}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </>
        )}
      </Card>

      {next && (
        <Card title={`Vote for Mission ${next}`}>
          <Muted>Propose a comfort-zone challenge for the whole group, and vote for the one you want. Vera announces the winner.</Muted>
          <ul className="mt-3 flex flex-col gap-2">
            {proposals.length === 0 && <Empty>No proposals yet. Be the first.</Empty>}
            {proposals.map((m) => (
              <li key={m.id}>
                <button disabled={busy} onClick={() => vote(m.id)} aria-pressed={myVote === m.id}
                  className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left ${myVote === m.id ? 'border-deep-pink' : 'border-line'}`}>
                  <span>{m.text}{m.proposed_by === userId && <span className="ml-2 text-xs text-concrete">yours</span>}</span>
                  <span className="shrink-0 text-sm text-concrete">{totals[m.id] ?? 0} {myVote === m.id ? '✓' : ''}</span>
                </button>
              </li>
            ))}
          </ul>
          <form onSubmit={propose} className="mt-3 flex gap-2">
            <Input value={proposal} onChange={(e) => setProposal(e.target.value)} maxLength={280} placeholder="Propose a mission" aria-label="Propose a mission" />
            <Button className="shrink-0">Add</Button>
          </form>
        </Card>
      )}
    </div>
  )
}

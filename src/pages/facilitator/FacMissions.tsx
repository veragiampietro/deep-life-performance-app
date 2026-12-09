import { useEffect, useState } from 'react'
import { db, missionRounds, parseDate, roundOfPosition, type CohortStep, type Mission } from '../../lib/db'
import { Button, Card, Empty, Input, Muted } from '../../components/ui'

export default function FacMissions({ cohortId, userId, steps }: { cohortId: string; userId: string; steps: CohortStep[] }) {
  const [missions, setMissions] = useState<Mission[]>([])
  const [totals, setTotals] = useState<Record<string, number>>({})
  const [first, setFirst] = useState('')
  const { current, missionSteps } = missionRounds(steps)

  async function load() {
    const { data } = await db().from('missions').select('id, round, text, status, proposed_by').eq('cohort_id', cohortId).order('created_at')
    setMissions((data ?? []) as Mission[])
    const t: Record<string, number> = {}
    for (const r of [2, 3, 4, 5]) {
      const { data: v } = await db().rpc('mission_vote_totals', { c: cohortId, r })
      for (const x of (v ?? []) as { mission_id: string; votes: number }[]) t[x.mission_id] = Number(x.votes)
    }
    setTotals(t)
  }
  useEffect(() => { load() }, [cohortId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function choose(m: Mission) {
    await db().from('missions').update({ status: 'proposed' }).eq('cohort_id', cohortId).eq('round', m.round).eq('status', 'chosen')
    await db().from('missions').update({ status: 'chosen' }).eq('id', m.id)
    load()
  }
  async function setMission1() {
    if (first.trim().length < 3) return
    await db().from('missions').update({ status: 'archived' }).eq('cohort_id', cohortId).eq('round', 1).eq('status', 'chosen')
    await db().from('missions').insert({ cohort_id: cohortId, round: 1, text: first.trim(), proposed_by: userId, status: 'chosen' })
    setFirst(''); load()
  }

  return (
    <div className="flex flex-col gap-5">
      <Muted>{current ? `Mission ${current} is running now.` : 'No mission has started yet.'} Participants vote on missions 2 to 5. Mission 6 is personal and private to each participant.</Muted>
      {missionSteps.filter((s) => roundOfPosition(s.template_steps.position) <= 5).map((s) => {
        const r = roundOfPosition(s.template_steps.position)
        const list = missions.filter((m) => m.round === r && m.status !== 'archived').sort((a, b) => (totals[b.id] ?? 0) - (totals[a.id] ?? 0))
        const chosen = list.find((m) => m.status === 'chosen')
        return (
          <Card key={s.id} title={`Mission ${r}${s.due_date ? ` · starts ${parseDate(s.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : ''}`}>
            {r === 1 ? (<>
              {chosen ? <p className="mb-3">{chosen.text}</p> : <Muted>Not written yet. Participants see it from its start date.</Muted>}
              <div className="mt-2 flex gap-2">
                <Input value={first} onChange={(e) => setFirst(e.target.value)} maxLength={280} placeholder={chosen ? 'Replace mission 1…' : 'Write mission 1…'} aria-label="Mission 1" />
                <Button onClick={setMission1} disabled={first.trim().length < 3}>Save</Button>
              </div>
            </>) : list.length === 0 ? <Empty>No proposals yet.</Empty> : (
              <ul className="flex flex-col divide-y divide-line">
                {list.map((m) => (
                  <li key={m.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                    <span><span className="block">{m.text}</span><span className="block text-sm text-concrete">{totals[m.id] ?? 0} votes{m.status === 'chosen' ? ' · chosen' : ''}</span></span>
                    {m.status !== 'chosen' && <Button variant="quiet" onClick={() => choose(m)}>Choose</Button>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        )
      })}
    </div>
  )
}

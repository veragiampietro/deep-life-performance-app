import { useEffect, useState } from 'react'
import { db } from '../../lib/db'
import { useRanking } from '../../components/Ranking'
import { Button, Card, Empty, Input, Muted } from '../../components/ui'

type Adj = { id: string; user_id: string; points: number; reason: string | null; created_at: string }

export default function Points({ cohortId, userId }: { cohortId: string; userId: string }) {
  const { rows, reload } = useRanking(cohortId)
  const [adj, setAdj] = useState<Adj[]>([])
  const [who, setWho] = useState('')
  const [pts, setPts] = useState('')
  const [why, setWhy] = useState('')
  async function load() {
    const { data } = await db().from('point_adjustments').select('id, user_id, points, reason, created_at').eq('cohort_id', cohortId).order('created_at', { ascending: false })
    setAdj((data ?? []) as Adj[])
  }
  useEffect(() => { load() }, [cohortId]) // eslint-disable-line react-hooks/exhaustive-deps
  async function add() {
    const n = parseInt(pts, 10)
    if (!who || !n) return
    await db().from('point_adjustments').insert({ cohort_id: cohortId, user_id: who, points: n, reason: why.trim() || null, created_by: userId })
    setPts(''); setWhy(''); load(); reload()
  }
  async function remove(id: string) { await db().from('point_adjustments').delete().eq('id', id); load(); reload() }
  const name = (id: string) => rows.find((r) => r.user_id === id)?.name ?? 'Participant'

  return (
    <div className="flex flex-col gap-5">
      <Card title="Ranking">
        <Muted>30 per breathing practice of 3+ minutes (max 3 a day), 20 per mission day, 50 per step, 30 per reflection, plus your secret adjustments. Participants see ranking names and totals only; people who opted out are hidden from others.</Muted>
        {rows.length === 0 ? <Empty>No participants yet.</Empty> : (
          <ol className="mt-3 flex flex-col divide-y divide-line">{rows.map((r, i) => (
            <li key={r.user_id} className="flex min-h-12 items-center gap-3 py-2"><span className="w-6 text-right text-muted">{i + 1}</span><span className="flex-1">{r.name}</span><span className="text-sm text-muted">{r.breathing_days_7}/7 days</span><span className="w-16 text-right tabular-nums">{r.points} pts</span></li>
          ))}</ol>
        )}
      </Card>
      <Card title="Secret bonus or penalty">
        <Muted>Only you see these. Participants only see the new total.</Muted>
        <div className="mt-3 flex flex-col gap-2">
          <select value={who} onChange={(e) => setWho(e.target.value)} aria-label="Participant" className="min-h-11 rounded-lg border border-line bg-page px-3 text-base text-ink">
            <option value="">Choose a participant</option>
            {rows.map((r) => <option key={r.user_id} value={r.user_id}>{r.name}</option>)}
          </select>
          <div className="flex gap-2">
            <Input type="number" value={pts} onChange={(e) => setPts(e.target.value)} placeholder="+100 or -50" aria-label="Points" className="w-32" />
            <Input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Your private note" aria-label="Reason" maxLength={200} />
          </div>
          <div className="flex justify-end"><Button onClick={add} disabled={!who || !parseInt(pts, 10)}>Add</Button></div>
        </div>
        {adj.length > 0 && (
          <ul className="mt-3 flex flex-col divide-y divide-line">{adj.map((a) => (
            <li key={a.id} className="flex min-h-12 items-center justify-between gap-3 py-2 text-sm">
              <span>{name(a.user_id)} · <b>{a.points > 0 ? `+${a.points}` : a.points}</b>{a.reason ? ` · ${a.reason}` : ''}</span>
              <button onClick={() => remove(a.id)} className="min-h-11 text-muted underline">Remove</button>
            </li>
          ))}</ul>
        )}
      </Card>
    </div>
  )
}

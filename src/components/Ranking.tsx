import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import { Card, Empty, Muted } from './ui'

export type RankRow = { user_id: string; name: string; breathing_days: number; breathing_days_7: number; points: number }

export function useRanking(cohortId: string) {
  const [rows, setRows] = useState<RankRow[]>([])
  const load = () => db().rpc('cohort_ranking', { c: cohortId }).then(({ data }) => setRows((data ?? []) as RankRow[]))
  useEffect(() => { load() }, [cohortId]) // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, reload: load }
}

export default function Ranking({ cohortId, userId }: { cohortId: string; userId: string }) {
  const { rows } = useRanking(cohortId)
  const [by, setBy] = useState<'points' | 'week' | 'all'>('points')
  const sorted = [...rows].sort((a, b) => by === 'points' ? b.points - a.points : by === 'week' ? b.breathing_days_7 - a.breathing_days_7 : b.breathing_days - a.breathing_days)
  const val = (r: RankRow) => by === 'points' ? `${r.points} pts` : by === 'week' ? `${r.breathing_days_7} days` : `${r.breathing_days} days`
  return (
    <Card title="Ranking">
      <div className="mb-3 flex gap-1" role="group" aria-label="Rank by">
        {([['points', 'Points'], ['week', 'Breathing, 7 days'], ['all', 'Breathing, overall']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setBy(k)} aria-pressed={by === k} className={`min-h-11 rounded-full px-3 text-sm ${by === k ? 'bg-bone font-semibold text-black' : 'text-concrete'}`}>{l}</button>
        ))}
      </div>
      {sorted.length === 0 ? <Empty>The ranking starts with the first breathing session.</Empty> : (
        <ol className="flex flex-col divide-y divide-line">
          {sorted.map((r, i) => (
            <li key={r.user_id} className={`flex min-h-12 items-center gap-3 py-2 ${r.user_id === userId ? 'text-deep-pink' : ''}`}>
              <span className="w-6 text-right tabular-nums text-concrete">{i + 1}</span>
              <span className="flex-1">{r.user_id === userId ? 'You' : r.name}</span>
              <span className="tabular-nums">{val(r)}</span>
            </li>
          ))}
        </ol>
      )}
      <Muted>Points come from breathing, mission days, steps and reflections. Vera may add surprises along the way.</Muted>
    </Card>
  )
}

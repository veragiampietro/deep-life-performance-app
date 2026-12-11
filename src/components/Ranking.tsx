import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import type { Avatar } from '../lib/prefs'
import AvatarFace from './AvatarFace'
import { Card, Empty, Muted } from './ui'

export type RankRow = { user_id: string; name: string; avatar: Avatar | null; breathing_days: number; breathing_days_7: number; points: number }
type WorldRow = { place: number; user_id: string; name: string; avatar: Avatar | null; points: number }

export function useRanking(cohortId: string) {
  const [rows, setRows] = useState<RankRow[]>([])
  const load = () => db().rpc('cohort_ranking', { c: cohortId }).then(({ data }) => setRows((data ?? []) as RankRow[]))
  useEffect(() => { load() }, [cohortId]) // eslint-disable-line react-hooks/exhaustive-deps
  return { rows, reload: load }
}

export default function Ranking({ cohortId, userId, world = false }: { cohortId: string; userId: string; world?: boolean }) {
  const { rows } = useRanking(cohortId)
  const [by, setBy] = useState<'points' | 'week' | 'world'>('points')
  const [wrows, setW] = useState<WorldRow[]>([])
  useEffect(() => { if (by === 'world') db().rpc('world_ranking').then(({ data }) => setW((data ?? []) as WorldRow[])) }, [by])
  const list = by === 'world'
    ? wrows.map((r) => ({ key: r.user_id, place: r.place, name: r.name, avatar: r.avatar, val: `${r.points} pts`, me: r.user_id === userId }))
    : [...rows].sort((a, b) => by === 'points' ? b.points - a.points : b.breathing_days_7 - a.breathing_days_7)
        .map((r, i) => ({ key: r.user_id, place: i + 1, name: r.name, avatar: r.avatar, val: by === 'points' ? `${r.points} pts` : `${r.breathing_days_7}/7 days`, me: r.user_id === userId }))
  const tabs: [typeof by, string][] = [['points', world ? 'My group' : 'Points'], ['week', 'Breathing, 7 days']]
  if (world) tabs.push(['world', 'Worldwide'])
  return (
    <Card title="Ranking">
      <div className="mb-3 flex flex-wrap gap-1" role="group" aria-label="Ranking">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => setBy(k)} aria-pressed={by === k} className={`min-h-11 rounded-full px-3 text-sm ${by === k ? 'bg-navy text-ivory' : 'text-muted'}`}>{l}</button>
        ))}
      </div>
      {list.length === 0 ? <Empty>The ranking starts with the first breathing practice.</Empty> : (
        <ol className="flex flex-col divide-y divide-line">
          {list.map((r) => (
            <li key={r.key} className={`flex min-h-12 items-center gap-3 py-2 ${r.me ? 'font-semibold text-accent' : ''}`}>
              <span className="w-7 text-right tabular-nums text-muted">{r.place}</span>
              <AvatarFace a={r.avatar} size={32} />
              <span className="flex-1">{r.me ? 'You' : r.name}</span>
              <span className="tabular-nums">{r.val}</span>
            </li>
          ))}
        </ol>
      )}
      <Muted>30 points for each breathing practice of 3 minutes or more (up to 3 a day), 20 per mission day, 50 per step, 30 per reflection. Vera may add surprises along the way.</Muted>
    </Card>
  )
}

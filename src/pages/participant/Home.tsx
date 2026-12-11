import { localDate, parseDate, type Cohort, type CohortStep, type Post } from '../../lib/db'
import { GRADUATION_STEPS } from '../../lib/programme'
import { Button, Card, Muted } from '../../components/ui'
import { ReactionBar, useReactions } from '../../components/Reactions'
import Ranking from '../../components/Ranking'
import Feed from './Feed'
import GuideCard from '../../components/GuideCard'

const fmt = (s: string) => parseDate(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

export default function Home({ userId, cohort, week, steps, done, breathedToday, latest, go }: {
  userId: string; cohort: Cohort; week: number; steps: CohortStep[]; done: Set<string>; breathedToday: boolean; latest: Post | null
  go: (tab: 'journey' | 'missions' | 'breathe') => void
}) {
  const count = steps.filter((s) => done.has(s.id)).length
  const pct = steps.length ? count / steps.length : 0
  const today = localDate()
  const next = steps.find((s) => !done.has(s.id))
  const overdue = steps.filter((s) => s.due_date && s.due_date < today && !done.has(s.id)).length
  const r = 52, c = 2 * Math.PI * r
  const { list, reload } = useReactions(latest ? [latest.id] : [])

  return (
    <div className="flex flex-col gap-5">
      <GuideCard next={breathedToday ? (next ? `${next.template_steps.title}, ${next.template_steps.detail?.toLowerCase() ?? ''}.` : 'enjoy your progress.') : 'five minutes of breathing in the Breathe tab.'} />
      <Card>
        <div className="flex items-center gap-5">
          <svg viewBox="0 0 120 120" className="h-28 w-28 shrink-0" role="img" aria-label={`${count} of ${steps.length} steps done`}>
            <circle cx="60" cy="60" r={r} fill="none" stroke="#FAF8F5" strokeWidth="10" />
            <circle cx="60" cy="60" r={r} fill="none" stroke="#4F82A6" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 60 60)" />
            <text x="60" y="58" textAnchor="middle" className="fill-ink text-[26px] font-bold">{Math.round(pct * 100)}%</text>
            <text x="60" y="78" textAnchor="middle" className="fill-muted text-[11px]">{count} of {steps.length}</text>
          </svg>
          <div>
            <p className="text-sm text-muted">{week === 0 ? `Starts ${fmt(cohort.start_date)}` : week > 12 ? 'Programme complete' : 'This week'}</p>
            <p className="text-3xl font-bold">{week >= 1 && week <= 12 ? `Week ${week} of 12` : cohort.name}</p>
            <p className="mt-1 text-sm text-muted">{count >= GRADUATION_STEPS ? 'Graduation depth reached.' : `${GRADUATION_STEPS - count} more steps to graduate.`}</p>
          </div>
        </div>
      </Card>

      <Card title="Today">
        <ul className="flex flex-col divide-y divide-line">
          <li className="flex min-h-14 items-center justify-between gap-3 py-2">
            <span>{breathedToday ? 'Breathing done today' : '5 minutes of breathing'}</span>
            {breathedToday ? <span className="text-sm text-accent">Done</span> : <Button onClick={() => go('breathe')}>Breathe</Button>}
          </li>
          {next && (
            <li className="flex min-h-14 items-center justify-between gap-3 py-2">
              <span>
                <span className="block">{next.template_steps.title}</span>
                <span className="block text-sm text-muted">{next.due_date ? fmt(next.due_date) : ''} · {next.template_steps.detail}</span>
              </span>
              <Button variant="quiet" onClick={() => go('journey')}>Open</Button>
            </li>
          )}
          <li className="flex min-h-14 items-center justify-between gap-3 py-2">
            <span>Mission of the week</span>
            <Button variant="quiet" onClick={() => go('missions')}>Open</Button>
          </li>
        </ul>
        {overdue > 1 && <p className="mt-3 text-sm text-muted">{overdue} past steps are still open. Reflect on them in your journey to catch up.</p>}
      </Card>

      {latest && (
        <Card title="From Vera">
          <p className="whitespace-pre-line">{latest.body}</p>
          <Muted>{new Date(latest.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}</Muted>
          <ReactionBar postId={latest.id} userId={userId} all={list} onChange={reload} />
        </Card>
      )}

      <Ranking cohortId={cohort.id} userId={userId} world={cohort.kind === 'self_guided'} />
      <Feed userId={userId} cohortId={cohort.id} />
    </div>
  )
}

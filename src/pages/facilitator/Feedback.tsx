import { useEffect, useState } from 'react'
import { db } from '../../lib/db'
import { SAT_TEXT } from '../../lib/satisfaction'
import { Card, Empty, Muted } from '../../components/ui'
import type { Row } from './Overview'

type S = { user_id: string; overall: number; recommend: number; answers: Record<string, string>; review: string | null; review_consent: boolean; review_name: string | null; created_at: string }

export default function Feedback({ cohortId, rows }: { cohortId: string; rows: Row[] }) {
  const [list, setList] = useState<S[]>([])
  useEffect(() => {
    db().from('satisfaction').select('user_id, overall, recommend, answers, review, review_consent, review_name, created_at').eq('cohort_id', cohortId)
      .order('created_at', { ascending: false }).then(({ data }) => setList((data ?? []) as S[]))
  }, [cohortId])
  const n = list.length
  const avg = n ? (list.reduce((a, s) => a + s.overall, 0) / n).toFixed(1) : '–'
  const nps = n ? Math.round(100 * (list.filter((s) => s.recommend >= 9).length - list.filter((s) => s.recommend <= 6).length) / n) : null
  const who = (id: string) => { const r = rows.find((x) => x.user_id === id); return r?.full_name || r?.email || 'Participant' }
  const reviews = list.filter((s) => s.review_consent && s.review)
  return (
    <div className="flex flex-col gap-5">
      <Card title="Satisfaction">
        <Muted>The questionnaire opens for participants 7 days after the last step. {n} of {rows.length} answered.</Muted>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-black p-4"><p className="text-xs text-concrete">Average satisfaction</p><p className="text-2xl font-bold">{avg}<span className="text-sm font-normal text-concrete"> /10</span></p></div>
          <div className="rounded-2xl bg-black p-4"><p className="text-xs text-concrete">Net Promoter Score</p><p className="text-2xl font-bold">{nps ?? '–'}</p></div>
        </div>
      </Card>
      <Card title="Reviews you may publish">
        {reviews.length === 0 ? <Empty>No reviews with permission yet.</Empty> : (
          <ul className="flex flex-col divide-y divide-line">{reviews.map((s) => (
            <li key={s.user_id} className="py-3"><p className="whitespace-pre-line">“{s.review}”</p><p className="text-sm text-concrete">{s.review_name || 'No signature given'}</p></li>
          ))}</ul>
        )}
      </Card>
      <Card title="All answers">
        {n === 0 ? <Empty>No answers yet.</Empty> : (
          <ul className="flex flex-col divide-y divide-line">{list.map((s) => (
            <li key={s.user_id} className="py-3 text-sm">
              <p className="font-semibold">{who(s.user_id)} · {s.overall}/10 · recommend {s.recommend}/10</p>
              {SAT_TEXT.map((t) => s.answers?.[t.key] ? <p key={t.key} className="mt-1"><span className="text-concrete">{t.q} </span>{s.answers[t.key]}</p> : null)}
              {s.review && !s.review_consent && <p className="mt-1"><span className="text-concrete">Review (not for publication): </span>{s.review}</p>}
            </li>
          ))}</ul>
        )}
      </Card>
    </div>
  )
}

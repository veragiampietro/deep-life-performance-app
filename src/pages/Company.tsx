import { useEffect, useState } from 'react'
import { db, loadCohort, weekOf, type Cohort } from '../lib/db'
import { SKILLS } from '../lib/programme'
import { KIND_LABEL, type AssessmentKind } from '../lib/assessment'
import { Card, Empty, Muted } from '../components/ui'

type Activity = { participants: number; avg_steps: number | null; pct_on_track: number | null; avg_breathing_days_7: number | null; steps_due: number }
type SkillRow = { assessment_kind: AssessmentKind | null; skill: string | null; avg_score: number | null; respondents: number | null }
const KINDS: AssessmentKind[] = ['start', 'mid', 'final', 'follow_up']

export default function Company({ cohortId }: { cohortId: string }) {
  const [cohort, setCohort] = useState<Cohort | null>(null)
  const [act, setAct] = useState<Activity | null>(null)
  const [skills, setSkills] = useState<SkillRow[]>([])
  const [loaded, setLoaded] = useState(false)
  const [sat, setSat] = useState<{ respondents: number; avg_overall: number | null; nps: number | null } | null>(null)

  useEffect(() => {
    Promise.all([loadCohort(cohortId), db().rpc('company_activity', { c: cohortId }), db().rpc('company_summary', { c: cohortId }), db().rpc('satisfaction_summary', { c: cohortId })])
      .then(([{ cohort }, a, s, f]) => {
        setSat(((f.data ?? []) as typeof sat[])[0] ?? null)
        setCohort(cohort); setAct(((a.data ?? []) as Activity[])[0] ?? null)
        setSkills(((s.data ?? []) as SkillRow[]).filter((r) => r.skill)); setLoaded(true)
      })
  }, [cohortId])

  if (!loaded) return <Empty>Loading…</Empty>
  const week = cohort ? weekOf(cohort.start_date) : 0
  const hidden = !act || act.avg_steps === null
  const kinds = KINDS.filter((k) => skills.some((r) => r.assessment_kind === k))
  return (
    <div className="flex flex-col gap-5">
      <Card title="Team results">
        <Muted>Group figures only. No names, no individual answers. Each figure appears once at least 5 people contributed to it.</Muted>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Programme" value={week >= 1 && week <= 12 ? `Week ${week}/12` : week > 12 ? 'Complete' : 'Not started'} />
          <Stat label="Participants" value={String(act?.participants ?? 0)} />
          <Stat label="On track" value={hidden ? '–' : `${act!.pct_on_track}%`} />
          <Stat label="Avg steps done" value={hidden ? '–' : `${act!.avg_steps}/15`} />
        </div>
        {hidden && <p className="mt-3 text-sm text-concrete">Figures appear when the cohort has 5 or more participants.</p>}
        {!hidden && <p className="mt-3 text-sm text-concrete">Breathing practice: on average {act!.avg_breathing_days_7} of the last 7 days.</p>}
      </Card>
      <Card title="Pressure Intelligence: group averages (1 to 10)">
        {kinds.length === 0 ? <Empty>No group results yet.</Empty> : (
          <table className="w-full text-sm">
            <thead><tr className="text-concrete"><th className="py-1 text-left font-normal">Skill</th>{kinds.map((k) => <th key={k} className="text-right font-normal">{KIND_LABEL[k]}</th>)}</tr></thead>
            <tbody>{SKILLS.map((s) => (
              <tr key={s} className="border-t border-line"><td className="py-2">{s}</td>{kinds.map((k) => <td key={k} className="text-right tabular-nums">{skills.find((r) => r.skill === s && r.assessment_kind === k)?.avg_score ?? '–'}</td>)}</tr>
            ))}</tbody>
          </table>
        )}
      </Card>
      <Card title="Satisfaction">
        {!sat || sat.avg_overall === null ? <Muted>Results appear once at least 5 participants have answered the questionnaire, 7 days after the programme ends.</Muted> : (
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Answers" value={String(sat.respondents)} />
            <Stat label="Satisfaction" value={`${sat.avg_overall}/10`} />
            <Stat label="Net Promoter Score" value={String(sat.nps)} />
          </div>
        )}
      </Card>
    </div>
  )
}
const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-black p-4"><p className="text-xs text-concrete">{label}</p><p className="text-xl font-bold">{value}</p></div>
)

import { supabase } from './supabase'
import type { StepKind } from './programme'

export const db = () => supabase!

export type Cohort = { id: string; name: string; start_date: string; company_id: string | null; kind: 'corporate' | 'self_guided' }
export type CohortStep = { id: string; due_date: string | null; template_steps: { position: number; week: number; kind: StepKind; title: string; detail: string | null } }
export type Mission = { id: string; round: number; text: string; status: 'proposed' | 'chosen' | 'archived'; proposed_by: string | null }
export type Post = { id: string; kind: 'update' | 'feed'; body: string; created_at: string; author_id: string | null; profiles: { full_name: string | null } | null }

export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const parseDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }

export function weekOf(start: string, today = new Date()) {
  const diff = Math.floor((today.getTime() - parseDate(start).getTime()) / 86400000)
  return Math.max(0, Math.min(13, Math.floor(diff / 7) + 1)) // 0 = not started, 13 = finished
}

// Mission rounds 1-6 sit at template positions 3, 5, 7, 9, 11, 13.
export const MISSION_POSITIONS = [3, 5, 7, 9, 11, 13]
export const roundOfPosition = (p: number) => MISSION_POSITIONS.indexOf(p) + 1

export async function loadCohort(cohortId: string) {
  const [{ data: cohort }, { data: steps }] = await Promise.all([
    db().from('cohorts').select('id, name, start_date, company_id, kind').eq('id', cohortId).single(),
    db().from('cohort_steps').select('id, due_date, template_steps(position, week, kind, title, detail)').eq('cohort_id', cohortId),
  ])
  const sorted = ((steps ?? []) as unknown as CohortStep[]).sort((a, b) => a.template_steps.position - b.template_steps.position)
  return { cohort: cohort as Cohort | null, steps: sorted }
}

/** The mission round people are living now, and the next round open for proposals and votes. */
export function missionRounds(steps: CohortStep[], today = localDate()) {
  const missionSteps = steps.filter((s) => s.template_steps.kind === 'mission')
  let current = 0
  for (const s of missionSteps) if (s.due_date && s.due_date <= today) current = roundOfPosition(s.template_steps.position)
  const next = current < 5 ? Math.max(2, current + 1) : null // rounds 2-5 are voted; 1 is set by Vera, 6 is personal
  return { current, next, missionSteps }
}

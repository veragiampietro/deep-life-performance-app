// The Limit Is You: 12 weeks, 15 steps (5 in person, 4 remote check-ins, 6 missions).
// A participant graduates after completing 12 of the 15 steps.
// Mirrors supabase/seed.sql; the database copy is the source of truth once connected.
export type StepKind = 'in_person' | 'check_in' | 'mission'
export type Step = { position: number; week: number; kind: StepKind; title: string; detail: string }

export const GRADUATION_STEPS = 12

export const STEPS: Step[] = [
  { position: 1, week: 1, kind: 'in_person', title: 'Beyond Control', detail: 'Breath, calm, accepting discomfort' },
  { position: 2, week: 2, kind: 'check_in', title: 'Remote check-in', detail: '45 minutes online' },
  { position: 3, week: 3, kind: 'mission', title: 'Mission 1', detail: 'Set by Vera' },
  { position: 4, week: 4, kind: 'in_person', title: 'Stronger Together', detail: 'Trust and breath holds in pairs' },
  { position: 5, week: 5, kind: 'mission', title: 'Mission 2', detail: 'Voted by the group' },
  { position: 6, week: 5, kind: 'check_in', title: 'Remote check-in', detail: '45 minutes online' },
  { position: 7, week: 6, kind: 'mission', title: 'Mission 3', detail: 'Mid-point assessment' },
  { position: 8, week: 7, kind: 'in_person', title: 'The Mind Game', detail: 'Freediving in a pool, small groups' },
  { position: 9, week: 8, kind: 'mission', title: 'Mission 4', detail: 'Voted by the group' },
  { position: 10, week: 8, kind: 'check_in', title: 'Remote check-in', detail: '45 minutes online' },
  { position: 11, week: 9, kind: 'mission', title: 'Mission 5', detail: 'Voted by the group' },
  { position: 12, week: 10, kind: 'in_person', title: 'Beyond the Comfort Zone', detail: 'Climbing' },
  { position: 13, week: 11, kind: 'mission', title: 'Mission 6', detail: 'Your personal mission' },
  { position: 14, week: 11, kind: 'check_in', title: 'Remote check-in', detail: '45 minutes online' },
  { position: 15, week: 12, kind: 'in_person', title: 'Leadership in Uncertainty', detail: 'Off-site finale and graduation' },
]

export const SKILLS = ['Self-regulation', 'Risk awareness', 'Adaptability', 'Communication', 'Trust', 'Judgement'] as const

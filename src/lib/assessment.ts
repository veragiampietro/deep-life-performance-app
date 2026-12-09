import { addDays, localDate, parseDate } from './db'

export type AssessmentKind = 'start' | 'mid' | 'final' | 'follow_up'
export const KIND_LABEL: Record<AssessmentKind, string> = { start: 'Start', mid: 'Mid-point', final: 'End', follow_up: '30 days later' }

/** Which self-assessment is open now, from the cohort start date. */
export function currentAssessment(start: string, today = localDate()): AssessmentKind | null {
  const s = parseDate(start)
  const at = (weeks: number, days = 0) => localDate(addDays(s, weeks * 7 + days))
  if (today < at(-1)) return null            // opens one week before the start
  if (today < at(5)) return 'start'          // weeks 1-5
  if (today < at(11)) return 'mid'           // weeks 6-11
  if (today < at(12, 30)) return 'final'     // week 12 until the follow-up
  return 'follow_up'
}

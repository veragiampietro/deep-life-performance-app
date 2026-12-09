import { localDate, parseDate, type Cohort, type CohortStep } from '../../lib/db'
import { Card, Empty, Muted } from '../../components/ui'

export type Row = { user_id: string; full_name: string | null; email: string | null; steps_done: number; overdue: number; breathing_days_7: number; last_active: string | null }
export const status = (r: Row) => (r.overdue >= 2 ? 'Behind' : r.overdue === 1 ? 'Watch' : 'On track')
const TONE = { 'On track': 'text-bone', Watch: 'text-concrete', Behind: 'text-signal-pink' } as const

export default function Overview({ cohort, week, steps, rows }: { cohort: Cohort; week: number; steps: CohortStep[]; rows: Row[] }) {
  const today = localDate()
  const due = steps.filter((s) => s.due_date && s.due_date < today).length
  const onTrack = rows.filter((r) => status(r) === 'On track').length
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-3 gap-3">
        <Stat label={week >= 1 && week <= 12 ? 'Week' : 'Starts'} value={week >= 1 && week <= 12 ? `${week}/12` : week > 12 ? 'Done' : parseDate(cohort.start_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} />
        <Stat label="Participants" value={String(rows.length)} />
        <Stat label="On track" value={rows.length ? `${onTrack}/${rows.length}` : '–'} />
      </div>
      <Card title="Who is on track">
        <Muted>{due} steps are past their date. Watch = 1 step past its date not done, Behind = 2 or more.</Muted>
        {rows.length === 0 ? <Empty>No participants yet. Invite them in People.</Empty> : (
          <div className="-mx-5 mt-3 overflow-x-auto px-5">
            <table className="w-full min-w-[480px] text-sm">
              <thead><tr className="text-left text-concrete"><th className="py-2 font-normal">Name</th><th className="font-normal">Status</th><th className="text-right font-normal">Steps</th><th className="text-right font-normal">Breathing (7 d)</th><th className="text-right font-normal">Last active</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.user_id} className="border-t border-line">
                    <td className="py-3">{r.full_name || r.email}</td>
                    <td className={TONE[status(r)]}>{status(r)}</td>
                    <td className="text-right tabular-nums">{r.steps_done}/{steps.length}</td>
                    <td className="text-right tabular-nums">{r.breathing_days_7}</td>
                    <td className="text-right">{r.last_active ? parseDate(r.last_active).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-2xl bg-graphite p-4"><p className="text-xs text-concrete">{label}</p><p className="text-2xl font-bold">{value}</p></div>
)

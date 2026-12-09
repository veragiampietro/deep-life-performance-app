import { useEffect, useState } from 'react'
import { db, type CohortStep } from '../../lib/db'
import { Card, Muted } from '../../components/ui'
import type { Row } from './Overview'

export default function Programme({ steps, rows, onChange }: { steps: CohortStep[]; rows: Row[]; onChange: () => void }) {
  const [att, setAtt] = useState<Set<string>>(new Set()) // `${user}:${step}`
  const inPerson = steps.filter((s) => s.template_steps.kind === 'in_person')

  async function load() {
    if (!steps.length) return
    const { data } = await db().from('step_progress').select('user_id, cohort_step_id').in('cohort_step_id', inPerson.map((s) => s.id))
    setAtt(new Set((data ?? []).map((r) => `${r.user_id}:${r.cohort_step_id}`)))
  }
  useEffect(() => { load() }, [steps]) // eslint-disable-line react-hooks/exhaustive-deps

  async function toggle(u: string, s: string) {
    const k = `${u}:${s}`
    if (att.has(k)) await db().from('step_progress').delete().match({ user_id: u, cohort_step_id: s })
    else await db().from('step_progress').insert({ user_id: u, cohort_step_id: s })
    load(); onChange()
  }
  async function move(id: string, date: string) {
    if (!date) return
    await db().from('cohort_steps').update({ due_date: date }).eq('id', id)
    onChange()
  }

  return (
    <div className="flex flex-col gap-5">
      <Card title="Dates">
        <Muted>Change a date if a session moves. Participants see the new date straight away.</Muted>
        <ul className="mt-3 flex flex-col divide-y divide-line">
          {steps.map((s) => (
            <li key={s.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
              <span><span className="block text-xs text-concrete">Week {s.template_steps.week}</span><span className={s.template_steps.kind === 'in_person' ? 'font-semibold' : ''}>{s.template_steps.title}</span></span>
              <input type="date" defaultValue={s.due_date ?? ''} onBlur={(e) => e.target.value !== s.due_date && move(s.id, e.target.value)}
                aria-label={`Date of ${s.template_steps.title}`} className="min-h-11 rounded-lg border border-line bg-black px-2 text-bone" />
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Attendance">
        <Muted>Tick who attended each in-person day. A tick also marks the step done for that person.</Muted>
        {rows.length === 0 ? <p className="mt-3 text-sm text-concrete">No participants yet.</p> : (
          <div className="-mx-5 mt-3 overflow-x-auto px-5">
            <table className="w-full min-w-[420px] text-sm">
              <thead><tr className="text-concrete"><th className="py-2 text-left font-normal">Name</th>{inPerson.map((s) => <th key={s.id} className="px-1 font-normal">W{s.template_steps.week}</th>)}</tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.user_id} className="border-t border-line">
                  <td className="py-2">{r.full_name || r.email}</td>
                  {inPerson.map((s) => (
                    <td key={s.id} className="text-center">
                      <input type="checkbox" checked={att.has(`${r.user_id}:${s.id}`)} onChange={() => toggle(r.user_id, s.id)}
                        aria-label={`${r.full_name || r.email} attended ${s.template_steps.title}`} className="h-6 w-6 accent-[#DE3F8C]" />
                    </td>
                  ))}
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

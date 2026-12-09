import { useEffect, useState } from 'react'
import { db } from '../../lib/db'
import { Button, Card, Empty, Input, Muted } from '../../components/ui'

type Invite = { id: string; email: string; role: 'participant' | 'facilitator' | 'sponsor'; full_name: string | null; accepted_at: string | null }
const ROLE = { participant: 'Participant', facilitator: 'Co-facilitator', sponsor: 'Company sponsor' } as const

export default function People({ cohortId, userId, onChange }: { cohortId: string; userId: string; onChange: () => void }) {
  const [list, setList] = useState<Invite[]>([])
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<Invite['role']>('participant')
  const [msg, setMsg] = useState('')

  async function load() {
    const { data } = await db().from('invitations').select('id, email, role, full_name, accepted_at').eq('cohort_id', cohortId).order('created_at', { ascending: false })
    setList((data ?? []) as Invite[])
  }
  useEffect(() => { load() }, [cohortId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function invite() {
    const e = email.trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { setMsg('Enter a valid email address.'); return }
    const { error } = await db().from('invitations').insert({ email: e, cohort_id: cohortId, role, full_name: name.trim() || null, invited_by: userId })
    if (error) { setMsg(error.code === '23505' ? 'This person is already invited with that role.' : 'Could not save the invitation.'); return }
    setEmail(''); setName(''); setMsg(`Invited. Send ${e} the app link; they sign in with this email.`)
    load(); onChange()
  }
  async function revoke(id: string) { await db().from('invitations').delete().eq('id', id); load() }

  return (
    <div className="flex flex-col gap-5">
      <Card title="Invite someone">
        <div className="flex flex-col gap-3">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" aria-label="Email" autoComplete="off" />
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name (optional)" aria-label="Name" maxLength={80} />
          <select value={role} onChange={(e) => setRole(e.target.value as Invite['role'])} aria-label="Role" className="min-h-11 rounded-lg border border-line bg-black px-3 text-base text-bone">
            {Object.entries(ROLE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <div className="flex items-center justify-end gap-3">{msg && <span role="status" className="text-sm text-concrete">{msg}</span>}<Button onClick={invite}>Invite</Button></div>
        </div>
        <Muted>The app sends no email yet. Share the app link yourself; invited people sign in with a code sent to their address.</Muted>
      </Card>
      <Card title="Invitations">
        {list.length === 0 ? <Empty>Nobody invited yet.</Empty> : (
          <ul className="flex flex-col divide-y divide-line">
            {list.map((i) => (
              <li key={i.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
                <span><span className="block">{i.full_name || i.email}</span><span className="block text-sm text-concrete">{i.full_name ? `${i.email} · ` : ''}{ROLE[i.role]} · {i.accepted_at ? 'joined' : 'not joined yet'}</span></span>
                {!i.accepted_at && <Button variant="quiet" onClick={() => revoke(i.id)}>Remove</Button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}

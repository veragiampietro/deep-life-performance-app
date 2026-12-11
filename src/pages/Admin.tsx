import { useEffect, useState } from 'react'
import { db } from '../lib/db'
import { useAuth } from '../lib/auth'
import { Button, Card, Input, Muted } from '../components/ui'

type Company = { id: string; name: string }

/** Admin only: create a company and a cohort. The creator becomes its facilitator. */
export default function Admin({ onCreated }: { onCreated?: () => void }) {
  const { reload } = useAuth()
  const [companies, setCompanies] = useState<Company[]>([])
  const [companyId, setCompanyId] = useState('')
  const [newCompany, setNewCompany] = useState('')
  const [name, setName] = useState('')
  const [start, setStart] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { db().from('companies').select('id, name').order('name').then(({ data }) => setCompanies((data ?? []) as Company[])) }, [])

  async function create() {
    if (!name.trim() || !start) { setMsg('Give the cohort a name and a start date.'); return }
    setBusy(true); setMsg('')
    let cid: string | null = companyId || null
    if (companyId === 'new') {
      if (!newCompany.trim()) { setMsg('Name the new company.'); setBusy(false); return }
      const { data, error } = await db().from('companies').insert({ name: newCompany.trim() }).select('id').single()
      if (error) { setMsg('Could not create the company.'); setBusy(false); return }
      cid = data.id
    }
    const { data: t } = await db().from('templates').select('id').eq('slug', 'the-limit-is-you').single()
    const { error } = await db().from('cohorts').insert({ name: name.trim(), start_date: start, company_id: cid, template_id: t?.id })
    setBusy(false)
    if (error) { setMsg('Could not create the cohort.'); return }
    setName(''); setStart(''); setNewCompany(''); setCompanyId('')
    setMsg('Cohort created. You are its facilitator.')
    reload(); onCreated?.()
  }

  return (
    <Card title="New cohort">
      <Muted>The Limit Is You, 12 weeks. Step dates are set from the start date and can be moved later.</Muted>
      <div className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm">Cohort name<Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. UBS Zurich, spring 2027" maxLength={80} /></label>
        <label className="flex flex-col gap-1 text-sm">Start date (week 1, first in-person day)<Input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label className="flex flex-col gap-1 text-sm">Company
          <select value={companyId} onChange={(e) => setCompanyId(e.target.value)} className="min-h-11 rounded-lg border border-line bg-page px-3 text-base text-ink">
            <option value="">None (test or private cohort)</option>
            {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            <option value="new">New company…</option>
          </select>
        </label>
        {companyId === 'new' && <Input value={newCompany} onChange={(e) => setNewCompany(e.target.value)} placeholder="Company name" aria-label="New company name" maxLength={80} />}
        <div className="flex items-center justify-end gap-3">{msg && <span role="status" className="text-sm text-muted">{msg}</span>}<Button onClick={create} disabled={busy}>Create cohort</Button></div>
      </div>
    </Card>
  )
}

/** Admin: create the keys for phone notifications, in this browser. */
export function PushKeys() {
  const [k, setK] = useState<{ publicKey: string; privateKey: string } | null>(null)
  return (
    <Card title="Phone notification keys">
      <Muted>Needed once. Create the keys, copy the public key to Claude, and paste both into Supabase secrets as VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY. The private key is created on this device; keep it only in Supabase.</Muted>
      {!k ? <div className="mt-3"><Button onClick={async () => setK(await (await import('../lib/push')).makeVapidKeys())}>Create keys</Button></div> : (
        <div className="mt-3 flex flex-col gap-2 text-sm">
          <label>Public key<Input readOnly value={k.publicKey} onFocus={(e) => e.target.select()} /></label>
          <label>Private key (secret)<Input readOnly value={k.privateKey} onFocus={(e) => e.target.select()} /></label>
        </div>
      )}
    </Card>
  )
}

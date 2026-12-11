import { useState } from 'react'
import { db } from '../lib/db'
import { useAuth } from '../lib/auth'
import { Button, Card, Muted } from '../components/ui'

/** Signed in, no programme yet: start the self-guided programme with a free first week. */
export default function Welcome() {
  const { reload, signOut } = useAuth()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  async function start() {
    setBusy(true); setErr('')
    const { error } = await db().rpc('join_self_guided')
    setBusy(false)
    if (error) setErr('Something went wrong. Please try again.'); else reload()
  }
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <p className="text-sm text-muted">12 weeks with Vera Giampietro</p>
        <h1 className="mt-1 font-serif text-4xl">Go deeper under pressure</h1>
        <p className="mt-3">Ten minutes a day: guided breathing, one small mission outside your comfort zone each week, and a short video from Vera. Built on Pressure Intelligence and its six skills.</p>
        <ul className="mt-4 flex flex-col gap-1 text-sm text-muted">
          <li>Weeks 1 to 4: Calm</li><li>Weeks 5 to 8: Stretch</li><li>Weeks 9 to 12: Pressure</li>
        </ul>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button onClick={start} disabled={busy}>Start week 1 for free</Button>
          <Muted>You join the group that starts next Monday.</Muted>
        </div>
        {err && <p role="alert" className="mt-2 text-sm text-alert">{err}</p>}
      </Card>
      <Muted>Here with your company? Your programme appears as soon as Vera adds you. <button onClick={signOut} className="min-h-11 underline">Sign out</button></Muted>
    </div>
  )
}

import { useState } from 'react'
import { demo, isConfigured } from './lib/supabase'
import { exitDemo } from './lib/demo'
import { useAuth } from './lib/auth'
import SignIn from './pages/SignIn'
import Participant from './pages/Participant'
import Facilitator from './pages/Facilitator'
import Company from './pages/Company'
import Admin from './pages/Admin'
import Welcome from './pages/Welcome'
import AvatarFace from './components/AvatarFace'
import { usePrefs } from './lib/usePrefs'
import Logo from './components/Logo'

const ROLE_LABEL = { participant: 'Participant', facilitator: 'Facilitator', sponsor: 'Company' } as const

export default function App() {
  const { loading, session, memberships, isAdmin, signOut } = useAuth()
  const [active, setActive] = useState(0)
  const { prefs } = usePrefs()

  if (!isConfigured) return <Notice title="Almost ready" body="The app is not connected to its database yet. Add the Supabase settings described in the README." />
  if (loading) return <Notice title="" body="Loading…" />
  if (!session) return <SignIn />
  if (memberships.length === 0 && isAdmin) return (
    <div className="mx-auto max-w-2xl px-5 py-8"><div className="mb-6 flex items-center justify-between"><Logo size={44} /><button onClick={signOut} className="min-h-11 text-sm text-muted underline">Sign out</button></div><Admin /></div>
  )
  if (memberships.length === 0) return (
    <div className="mx-auto max-w-2xl px-5 py-8"><div className="mb-6"><Logo size={56} /></div><Welcome /></div>
  )

  const m = memberships[Math.min(active, memberships.length - 1)]
  return (
    <div className="mx-auto max-w-2xl px-5 pb-16">
      {demo && (
        <div className="-mx-5 flex items-center justify-between gap-3 bg-navy px-5 py-2 text-sm text-ivory">
          <span>Demo with sample data. Nothing is saved.</span>
          <button onClick={exitDemo} className="min-h-9 shrink-0 underline">Exit demo</button>
        </div>
      )}
      <header className="flex items-center justify-between py-5">
        <div className="flex items-center gap-3"><Logo size={44} /><span className="text-sm text-muted">{m.cohort_name}</span></div>
        <div className="flex items-center gap-3"><AvatarFace a={prefs.avatar} size={36} /><button onClick={signOut} className="min-h-11 text-sm text-muted underline">{demo ? 'Exit' : 'Sign out'}</button></div>
      </header>
      {memberships.length > 1 && (
        <nav className="mb-5 flex gap-2 overflow-x-auto" aria-label="Your views">
          {memberships.map((x, i) => (
            <button key={x.cohort_id + x.role} onClick={() => setActive(i)} aria-pressed={i === active}
              className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${i === active ? 'bg-navy text-ivory' : 'bg-card text-ink'}`}>
              {ROLE_LABEL[x.role]} · {x.cohort_name}
            </button>
          ))}
        </nav>
      )}
      {m.role === 'participant' && <Participant key={m.cohort_id} cohortId={m.cohort_id} />}
      {m.role === 'facilitator' && <Facilitator key={m.cohort_id} cohortId={m.cohort_id} />}
      {m.role === 'sponsor' && <Company key={m.cohort_id} cohortId={m.cohort_id} />}
    </div>
  )
}

function Notice({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo size={140} />
      {title && <h1 className="text-xl font-semibold">{title}</h1>}
      <p className="text-muted">{body}</p>
      {action}
    </main>
  )
}

import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setState('sending')
    // Invite-only: shouldCreateUser false, so only people Vera invited can sign in.
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false, emailRedirectTo: window.location.origin } })
    if (error) { setError('We could not send a link to this address. Check it, or ask Vera for an invitation.'); setState('error') }
    else setState('sent')
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-8 px-6">
      <Logo size={160} />
      {state === 'sent' ? (
        <p className="text-center">Check your inbox. We sent a sign-in link to <b>{email}</b>.</p>
      ) : (
        <form onSubmit={submit} className="flex w-full flex-col gap-3">
          <label htmlFor="email" className="text-sm text-concrete">Your work email</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="min-h-12 rounded-lg border border-line bg-graphite px-4 text-base text-bone" />
          <button disabled={state === 'sending'} className="min-h-12 rounded-lg bg-deep-pink font-semibold text-bone disabled:opacity-60">
            {state === 'sending' ? 'Sending…' : 'Send me a sign-in link'}
          </button>
          {state === 'error' && <p role="alert" className="text-sm text-signal-pink">{error}</p>}
          <p className="text-xs text-concrete">No password needed. Your answers stay private and are never used in performance reviews.</p>
        </form>
      )}
    </main>
  )
}

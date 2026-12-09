import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import Logo from '../components/Logo'

export default function SignIn() {
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')
  const [code, setCode] = useState('')

  async function verify(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    if (error) setError('That code did not work. Codes expire after one hour; ask for a new one.')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setState('sending')
    // Invite-only: the database hook (hook_invite_only) refuses any email Vera has not invited.
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true, emailRedirectTo: window.location.origin } })
    if (error) {
      setError(/invitation/i.test(error.message) ? 'This email has not been invited yet. Ask Vera for an invitation.' : 'We could not send an email to this address. Check it and try again in a minute.')
      setState('error')
    }
    else setState('sent')
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-8 px-6">
      <Logo size={160} />
      {state === 'sent' ? (
        <form onSubmit={verify} className="flex w-full flex-col gap-3 text-center">
          <p>Check your inbox. We sent an email to <b>{email}</b>. Tap its link, or type the 6-digit code here.</p>
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={10} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            aria-label="Code from the email" className="min-h-12 rounded-lg border border-line bg-graphite px-4 text-center text-2xl tracking-widest text-bone" />
          <button disabled={code.length < 6} className="min-h-12 rounded-lg bg-deep-pink font-semibold text-bone disabled:opacity-60">Sign in</button>
          {error && <p role="alert" className="text-sm text-signal-pink">{error}</p>}
          <button type="button" onClick={() => { setState('idle'); setCode(''); setError('') }} className="min-h-11 text-sm text-concrete underline">Use another email</button>
        </form>
      ) : (
        <form onSubmit={submit} className="flex w-full flex-col gap-3">
          <label htmlFor="email" className="text-sm text-concrete">Your work email</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="min-h-12 rounded-lg border border-line bg-graphite px-4 text-base text-bone" />
          <button disabled={state === 'sending'} className="min-h-12 rounded-lg bg-deep-pink font-semibold text-bone disabled:opacity-60">
            {state === 'sending' ? 'Sending…' : 'Email me a sign-in code'}
          </button>
          {state === 'error' && <p role="alert" className="text-sm text-signal-pink">{error}</p>}
          <p className="text-xs text-concrete">No password needed. Your answers stay private and are never used in performance reviews.</p>
        </form>
      )}
    </main>
  )
}

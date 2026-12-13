import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { demo, supabase } from './supabase'
import { exitDemo } from './demo'

export type Role = 'participant' | 'facilitator' | 'sponsor'
export type Membership = { cohort_id: string; role: Role; cohort_name: string }

type AuthState = {
  loading: boolean
  session: Session | null
  memberships: Membership[]
  isAdmin: boolean
  signOut: () => Promise<void>
  reload: () => void
}

const Ctx = createContext<AuthState>({ loading: true, session: null, memberships: [], isAdmin: false, signOut: async () => {}, reload: () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!supabase) { setLoading(false); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!supabase || !session) { setMemberships([]); setIsAdmin(false); return }
    const uid = session.user.id
    supabase.from('memberships').select('cohort_id, role, cohorts(name)').eq('user_id', uid).then(({ data }) => {
      setMemberships((data ?? []).map((m: any) => ({ cohort_id: m.cohort_id, role: m.role, cohort_name: m.cohorts?.name ?? '' })))
    })
    supabase.from('profiles').select('is_admin').eq('id', uid).single().then(({ data }) => setIsAdmin(Boolean(data?.is_admin)))
  }, [session, tick])

  const signOut = async () => { if (demo) { exitDemo(); return } await supabase?.auth.signOut() }
  return <Ctx.Provider value={{ loading, session, memberships, isAdmin, signOut, reload: () => setTick((t) => t + 1) }}>{children}</Ctx.Provider>
}

export const useAuth = () => useContext(Ctx)

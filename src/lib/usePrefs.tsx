import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'
import { applyPrefs, cachedPrefs, type Prefs } from './prefs'

const Ctx = createContext<{ prefs: Prefs; save: (p: Prefs) => void }>({ prefs: {}, save: () => {} })

export function PrefsProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const [prefs, setPrefs] = useState<Prefs>(cachedPrefs)
  useEffect(() => { applyPrefs(prefs) }, [prefs])
  useEffect(() => {
    if (!supabase || !session) return
    supabase.from('profiles').select('prefs').eq('id', session.user.id).single().then(({ data }) => { if (data?.prefs) setPrefs(data.prefs as Prefs) })
  }, [session])
  const save = (p: Prefs) => {
    setPrefs(p)
    if (supabase && session) supabase.from('profiles').update({ prefs: p }).eq('id', session.user.id).then(() => {})
  }
  return <Ctx.Provider value={{ prefs, save }}>{children}</Ctx.Provider>
}
export const usePrefs = () => useContext(Ctx)

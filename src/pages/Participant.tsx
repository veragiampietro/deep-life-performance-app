import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { db, loadCohort, localDate, weekOf, type Cohort, type CohortStep, type Post } from '../lib/db'
import { Tabs, Empty } from '../components/ui'
import Home from './participant/Home'
import Journey from './participant/Journey'
import Missions from './participant/Missions'
import Breathe from './participant/Breathe'
import Me from './participant/Me'

type Tab = 'home' | 'journey' | 'missions' | 'breathe' | 'me'
const TABS: [Tab, string][] = [['home', 'Home'], ['journey', 'Journey'], ['missions', 'Missions'], ['breathe', 'Breathe'], ['me', 'Me']]

export default function Participant({ cohortId }: { cohortId: string }) {
  const { session } = useAuth()
  const userId = session!.user.id
  const [tab, setTab] = useState<Tab>('home')
  const [cohort, setCohort] = useState<Cohort | null>(null)
  const [steps, setSteps] = useState<CohortStep[]>([])
  const [done, setDone] = useState<Set<string>>(new Set())
  const [breathedToday, setBreathedToday] = useState(false)
  const [latest, setLatest] = useState<Post | null>(null)
  const [loaded, setLoaded] = useState(false)

  const refresh = useCallback(async () => {
    const [{ cohort, steps }, { data: prog }, { data: br }, { data: up }] = await Promise.all([
      loadCohort(cohortId),
      db().from('step_progress').select('cohort_step_id').eq('user_id', userId),
      db().from('breathing_sessions').select('id').eq('user_id', userId).eq('done_on', localDate()).limit(1),
      db().from('posts').select('id, kind, body, created_at, author_id, profiles(full_name)').eq('cohort_id', cohortId).eq('kind', 'update').order('created_at', { ascending: false }).limit(1),
    ])
    setCohort(cohort); setSteps(steps)
    setDone(new Set((prog ?? []).map((r) => r.cohort_step_id as string)))
    setBreathedToday((br ?? []).length > 0)
    setLatest(((up ?? [])[0] as unknown as Post) ?? null)
    setLoaded(true)
  }, [cohortId, userId])
  useEffect(() => { refresh() }, [refresh])

  if (!loaded) return <Empty>Loading…</Empty>
  if (!cohort) return <Empty>This cohort could not be loaded.</Empty>
  const change = (t: Tab) => { setTab(t); window.scrollTo(0, 0) }
  return (
    <section>
      <Tabs tabs={TABS} value={tab} onChange={change} />
      {tab === 'home' && <Home userId={userId} cohort={cohort} week={weekOf(cohort.start_date)} steps={steps} done={done} breathedToday={breathedToday} latest={latest} go={change} />}
      {tab === 'journey' && <Journey userId={userId} steps={steps} done={done} onChange={refresh} />}
      {tab === 'missions' && <Missions userId={userId} cohortId={cohortId} steps={steps} />}
      {tab === 'breathe' && <Breathe userId={userId} onLogged={refresh} />}
      {tab === 'me' && <Me userId={userId} cohort={cohort} steps={steps} done={done} />}
    </section>
  )
}

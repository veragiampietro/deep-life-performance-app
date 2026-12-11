import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../lib/auth'
import { db, loadCohort, weekOf, type Cohort, type CohortStep } from '../lib/db'
import { Tabs, Empty } from '../components/ui'
import Overview, { type Row } from './facilitator/Overview'
import People from './facilitator/People'
import Programme from './facilitator/Programme'
import FacMissions from './facilitator/FacMissions'
import Updates from './facilitator/Updates'
import Admin, { PushKeys } from './Admin'
import Points from './facilitator/Points'
import Feedback from './facilitator/Feedback'

type Tab = 'overview' | 'people' | 'programme' | 'missions' | 'updates' | 'points' | 'feedback' | 'admin'

export default function Facilitator({ cohortId }: { cohortId: string }) {
  const { session, isAdmin } = useAuth()
  const userId = session!.user.id
  const [tab, setTab] = useState<Tab>('overview')
  const [cohort, setCohort] = useState<Cohort | null>(null)
  const [steps, setSteps] = useState<CohortStep[]>([])
  const [rows, setRows] = useState<Row[]>([])
  const [loaded, setLoaded] = useState(false)

  const refresh = useCallback(async () => {
    const [{ cohort, steps }, { data }] = await Promise.all([loadCohort(cohortId), db().rpc('cohort_overview', { c: cohortId })])
    setCohort(cohort); setSteps(steps); setRows((data ?? []) as Row[]); setLoaded(true)
  }, [cohortId])
  useEffect(() => { refresh() }, [refresh])

  if (!loaded) return <Empty>Loading…</Empty>
  if (!cohort) return <Empty>This cohort could not be loaded.</Empty>
  const tabs: [Tab, string][] = [['overview', 'Overview'], ['people', 'People'], ['programme', 'Programme'], ['missions', 'Missions'], ['updates', 'Updates'], ['points', 'Points'], ['feedback', 'Feedback']]
  if (isAdmin) tabs.push(['admin', 'Admin'])
  return (
    <section>
      <Tabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === 'overview' && <Overview cohort={cohort} week={weekOf(cohort.start_date)} steps={steps} rows={rows} />}
      {tab === 'people' && <People cohortId={cohortId} userId={userId} onChange={refresh} />}
      {tab === 'programme' && <Programme steps={steps} rows={rows} onChange={refresh} />}
      {tab === 'missions' && <FacMissions cohortId={cohortId} userId={userId} steps={steps} />}
      {tab === 'updates' && <Updates cohortId={cohortId} userId={userId} />}
      {tab === 'points' && <Points cohortId={cohortId} userId={userId} />}
      {tab === 'feedback' && <Feedback cohortId={cohortId} rows={rows} />}
      {tab === 'admin' && <div className="flex flex-col gap-5"><Admin /><PushKeys /></div>}
    </section>
  )
}

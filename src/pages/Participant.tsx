import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import DiveLine from '../components/DiveLine'
import { GRADUATION_STEPS, STEPS } from '../lib/programme'

export default function Participant({ cohortId }: { cohortId: string }) {
  const { session } = useAuth()
  const [done, setDone] = useState<Set<number>>(new Set())

  useEffect(() => {
    if (!supabase || !session) return
    supabase.from('step_progress').select('cohort_steps!inner(cohort_id, template_steps(position))')
      .eq('user_id', session.user.id).eq('cohort_steps.cohort_id', cohortId)
      .then(({ data }) => setDone(new Set((data ?? []).map((r: any) => r.cohort_steps?.template_steps?.position).filter(Boolean))))
  }, [session, cohortId])

  const pct = Math.round((done.size / STEPS.length) * 100)
  return (
    <section className="flex flex-col gap-6">
      <div className="rounded-2xl bg-graphite p-5">
        <p className="text-sm text-concrete">Your progress</p>
        <p className="text-4xl font-bold">{done.size} <span className="text-lg font-normal text-concrete">of {STEPS.length} steps</span></p>
        <div className="mt-3 h-2 rounded-full bg-black"><div className="h-2 rounded-full bg-deep-pink" style={{ width: `${pct}%` }} /></div>
        <p className="mt-2 text-sm text-concrete">Complete {GRADUATION_STEPS} steps to graduate.</p>
      </div>
      <div className="rounded-2xl bg-graphite p-5">
        <h2 className="mb-4 text-lg font-semibold">Your dive line</h2>
        <DiveLine done={done} />
      </div>
    </section>
  )
}

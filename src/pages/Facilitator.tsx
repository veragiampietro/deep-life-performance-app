export default function Facilitator({ cohortName }: { cohortName: string }) {
  return (
    <section className="rounded-2xl bg-graphite p-5">
      <h2 className="text-lg font-semibold">{cohortName}: facilitator view</h2>
      <p className="mt-2 text-concrete">Cohort overview, who is on track, mission voting and posts arrive in Phase 1.</p>
    </section>
  )
}

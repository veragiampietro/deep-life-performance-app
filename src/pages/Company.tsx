export default function Company({ cohortName }: { cohortName: string }) {
  return (
    <section className="rounded-2xl bg-graphite p-5">
      <h2 className="text-lg font-semibold">{cohortName}: team results</h2>
      <p className="mt-2 text-concrete">Group figures only, never individual answers. Figures appear once at least 5 people have contributed. Arrives in Phase 2.</p>
    </section>
  )
}

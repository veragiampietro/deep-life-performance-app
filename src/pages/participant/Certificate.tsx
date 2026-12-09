import Logo from '../../components/Logo'

export default function Certificate({ name, cohort, steps, date }: { name: string; cohort: string; steps: number; date: string }) {
  return (
    <div id="certificate" className="flex aspect-[1.414] w-full flex-col items-center justify-center gap-3 rounded-xl border border-deep-pink bg-black p-6 text-center">
      <Logo size={64} />
      <p className="text-xs uppercase tracking-[0.3em] text-concrete">Certificate of completion</p>
      <p className="text-2xl font-bold sm:text-3xl">{name}</p>
      <p className="text-sm text-concrete">has completed</p>
      <p className="text-lg font-semibold">The Limit Is You</p>
      <p className="text-sm text-concrete">12-week Pressure Intelligence programme · {steps} of 15 steps · {cohort}</p>
      <div className="mt-2 h-px w-24 bg-deep-pink" />
      <p className="text-sm">Vera Giampietro · Deep Life Performance</p>
      <p className="text-xs text-concrete">{date}</p>
    </div>
  )
}

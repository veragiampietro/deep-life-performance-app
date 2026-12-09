import { STEPS, GRADUATION_STEPS } from '../lib/programme'

// The journey as a freediving line: buoy at the surface, bottom weight at week 12.
export default function DiveLine({ done }: { done: Set<number> }) {
  return (
    <ol className="relative ml-4 border-l border-line pl-6" aria-label="Your 15 steps">
      <li className="mb-4 -ml-[34px] flex items-center gap-3 text-sm text-concrete">
        <span aria-hidden className="block h-4 w-4 rounded-full border-2 border-bone bg-black" /> Surface
      </li>
      {STEPS.map((s) => {
        const isDone = done.has(s.position)
        const big = s.kind === 'in_person'
        return (
          <li key={s.position} className="relative mb-5">
            <span aria-hidden className={`absolute top-1 rounded-full ${big ? '-left-[33px] h-4 w-4' : '-left-[31px] h-3 w-3'} ${isDone ? 'bg-deep-pink' : big ? 'bg-bone' : 'bg-graphite border border-concrete'}`} />
            <p className="text-xs text-concrete">Week {s.week}{s.position === GRADUATION_STEPS ? ' · graduation depth' : ''}</p>
            <p className={big ? 'font-semibold' : ''}>{s.title}</p>
            <p className="text-sm text-concrete">{s.detail}</p>
          </li>
        )
      })}
      <li className="-ml-[35px] flex items-center gap-3 text-sm text-concrete">
        <span aria-hidden className="block h-3 w-5 bg-concrete" /> 30 days later: follow-up
      </li>
    </ol>
  )
}

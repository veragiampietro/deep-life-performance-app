import type { ReactNode, ButtonHTMLAttributes } from 'react'

export function Card({ title, children, className = '' }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-graphite p-5 ${className}`}>
      {title && <h2 className="mb-3 text-lg font-semibold">{title}</h2>}
      {children}
    </section>
  )
}

export function Button({ variant = 'primary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'quiet' }) {
  const v = variant === 'primary' ? 'bg-deep-pink text-bone font-semibold' : 'border border-line bg-black text-bone'
  return <button {...p} className={`min-h-11 rounded-lg px-4 disabled:opacity-50 ${v} ${className}`} />
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (t: T) => void }) {
  return (
    <nav className="sticky top-0 z-10 -mx-5 mb-5 flex gap-1 overflow-x-auto bg-black/95 px-5 py-2 backdrop-blur" aria-label="Sections">
      {tabs.map(([k, label]) => (
        <button key={k} onClick={() => onChange(k)} aria-current={value === k ? 'page' : undefined}
          className={`min-h-11 shrink-0 rounded-full px-4 text-sm ${value === k ? 'bg-bone font-semibold text-black' : 'text-concrete'}`}>
          {label}
        </button>
      ))}
    </nav>
  )
}

export const Muted = ({ children }: { children: ReactNode }) => <p className="text-sm text-concrete">{children}</p>
export const Input = (p: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input {...p} className={`min-h-11 w-full rounded-lg border border-line bg-black px-3 text-base text-bone ${p.className ?? ''}`} />
)
export const TextArea = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...p} className={`min-h-24 w-full rounded-lg border border-line bg-black p-3 text-base text-bone ${p.className ?? ''}`} />
)
export function Empty({ children }: { children: ReactNode }) { return <p className="py-4 text-center text-sm text-concrete">{children}</p> }

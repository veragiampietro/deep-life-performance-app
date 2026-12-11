import { useEffect, useRef, type ReactNode } from 'react'
export default function Dialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close() }, [open])
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto max-h-[90vh] w-[min(560px,94vw)] rounded-2xl bg-card p-0 text-ink backdrop:bg-ink/60">
      <div className="p-5">{children}</div>
    </dialog>
  )
}

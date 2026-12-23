import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function ProgressBar({ value, className = '', color = 'bg-accent' }: { value: number; className?: string; color?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-surface-2 ${className}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${color} transition-[width] duration-700 ease-out`} style={{ width: `${pct}%` }} />
    </div>
  )
}

/** Bottom sheet on phones, centred dialog on wider screens. */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="safe-bottom max-h-[92dvh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-[28px] border border-line bg-surface px-5 pt-2 shadow-2xl sm:rounded-[28px] sm:pt-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line sm:hidden" />
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-fg">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <div className="pb-2">{children}</div>
      </div>
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 rounded-2xl bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`min-h-10 flex-1 rounded-xl px-3 text-[15px] font-semibold transition ${
            value === o.value ? 'bg-surface text-fg shadow-sm' : 'text-muted hover:text-fg'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ emoji, title, hint, children }: { emoji: string; title: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-1.5 py-8 text-center">
      <div className="mb-1 animate-float text-4xl">{emoji}</div>
      <p className="text-[17px] font-semibold text-fg">{title}</p>
      {hint && <p className="max-w-xs text-[15px] text-muted">{hint}</p>}
      {children && <div className="mt-3">{children}</div>}
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

/** A row of pill buttons for choosing one option. */
export function Chips<T extends string | number>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={String(o.value)} type="button" onClick={() => onChange(o.value)} className={`chip ${value === o.value ? 'chip-on' : ''}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function PageHeader({ kicker, title, right }: { kicker: string; title: string; right?: ReactNode }) {
  return (
    <header className="flex items-end justify-between gap-3 pt-2">
      <div className="min-w-0">
        <p className="text-[15px] text-muted">{kicker}</p>
        <h1 className="truncate text-[30px] leading-tight font-bold tracking-tight text-fg">{title}</h1>
      </div>
      {right}
    </header>
  )
}

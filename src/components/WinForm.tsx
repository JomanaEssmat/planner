import { useState, type FormEvent } from 'react'
import type { Achievement, AchievementType } from '../types'
import { useStore } from '../store'
import { todayKey } from '../lib/dates'
import { TEMPLATES, TEMPLATE_BY_TYPE } from '../lib/templates'
import { Field, Modal } from './ui'

export function WinForm({ win, onClose }: { win: Achievement | null; onClose: () => void }) {
  const addAchievement = useStore((s) => s.addAchievement)
  const updateAchievement = useStore((s) => s.updateAchievement)
  const [type, setType] = useState<AchievementType | null>(win?.type ?? null)
  const [title, setTitle] = useState(win?.title ?? '')
  const [date, setDate] = useState(win?.date ?? todayKey())
  const [fields, setFields] = useState<Record<string, string>>(win?.fields ?? {})
  const tpl = type ? TEMPLATE_BY_TYPE[type] : null

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!type || !title.trim()) return
    const clean = Object.fromEntries(
      Object.entries(fields)
        .map(([k, v]) => [k, v.trim()])
        .filter(([, v]) => v),
    )
    if (win) updateAchievement(win.id, { title: title.trim(), date: date || todayKey(), fields: clean })
    else addAchievement({ type, title: title.trim(), date: date || todayKey(), fields: clean })
    onClose()
  }

  if (!tpl) {
    return (
      <Modal open onClose={onClose} title="What did you achieve? 🎉">
        <div className="grid grid-cols-2 gap-3">
          {TEMPLATES.map((t) => (
            <button
              key={t.type}
              onClick={() => setType(t.type)}
              className="flex flex-col items-start rounded-2xl border border-line bg-surface-2/60 p-4 text-left transition active:scale-95"
            >
              <span className={`mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${t.gradient} text-2xl`}>{t.emoji}</span>
              <span className="text-base font-semibold text-fg">{t.label}</span>
              <span className="text-[13px] font-semibold text-xp">+{t.xp} XP</span>
            </button>
          ))}
        </div>
      </Modal>
    )
  }

  return (
    <Modal open onClose={onClose} title={win ? 'Edit win' : `${tpl.emoji} New ${tpl.label.toLowerCase()}`}>
      <form onSubmit={submit} className="space-y-4">
        {!win && (
          <button type="button" className="text-[15px] font-semibold text-accent" onClick={() => setType(null)}>
            ← Pick another type
          </button>
        )}
        <Field label={tpl.titleLabel}>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tpl.titlePlaceholder} dir="auto" />
        </Field>
        <Field label="Date">
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        {tpl.fields.map((f) => {
          const value = fields[f.key] ?? ''
          const set = (v: string) => setFields((prev) => ({ ...prev, [f.key]: v }))
          return (
            <Field key={f.key} label={f.label}>
              {f.kind === 'textarea' ? (
                <textarea className="input min-h-20" value={value} onChange={(e) => set(e.target.value)} placeholder={f.placeholder} dir="auto" />
              ) : f.kind === 'select' ? (
                <select className="input" value={value} onChange={(e) => set(e.target.value)}>
                  <option value="">Choose…</option>
                  {f.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  className="input"
                  type={f.kind === 'number' ? 'number' : f.kind === 'url' ? 'url' : 'text'}
                  inputMode={f.kind === 'number' ? 'numeric' : f.kind === 'url' ? 'url' : undefined}
                  value={value}
                  onChange={(e) => set(e.target.value)}
                  placeholder={f.placeholder}
                  dir={f.kind === 'text' ? 'auto' : undefined}
                />
              )}
            </Field>
          )
        })}
        <button className="btn-primary w-full" disabled={!title.trim()}>
          {win ? 'Save changes' : `Log it · +${tpl.xp} XP 🚀`}
        </button>
      </form>
    </Modal>
  )
}

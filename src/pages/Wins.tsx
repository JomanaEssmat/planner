import { useMemo, useState, type FormEvent } from 'react'
import { ChevronDown, ClipboardCopy, ExternalLink, FileDown, FileText, Pencil, Plus, Share2, Trash2 } from 'lucide-react'
import type { Achievement, AchievementType } from '../types'
import { useStore } from '../store'
import { toast } from '../ui'
import { fromKey, todayKey } from '../lib/dates'
import { TEMPLATES, TEMPLATE_BY_TYPE, type TemplateDef } from '../lib/templates'
import { bragDocument, copyText, cvBullets, cvLine, downloadFile, linkedInPost } from '../lib/export'
import { Empty, Field, Modal } from '../components/ui'

export function Wins() {
  const achievements = useStore((s) => s.achievements)
  const goals = useStore((s) => s.goals)
  const vision = useStore((s) => s.vision)
  const name = useStore((s) => s.settings.name)
  const [filter, setFilter] = useState<AchievementType | 'all'>('all')
  const [form, setForm] = useState<{ win: Achievement | null } | null>(null)

  const stats = useMemo(() => {
    const counts = new Map<AchievementType, number>()
    for (const a of achievements) counts.set(a.type, (counts.get(a.type) ?? 0) + 1)
    const month = todayKey().slice(0, 7)
    return {
      counts,
      xp: achievements.reduce((s, a) => s + TEMPLATE_BY_TYPE[a.type].xp, 0),
      thisMonth: achievements.filter((a) => a.date.startsWith(month)).length,
    }
  }, [achievements])

  const shown = achievements
    .filter((a) => filter === 'all' || a.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))

  const exportBrag = () => {
    downloadFile(`brag-document-${todayKey()}.md`, bragDocument(achievements, goals, vision, name), 'text/markdown')
    toast('📄 Brag document downloaded')
  }
  const copyCv = async () => {
    toast((await copyText(cvBullets(achievements))) ? '📋 CV bullets copied' : 'Could not copy', 'info')
  }

  return (
    <div className="space-y-5">
      <header className="pt-2">
        <p className="text-sm text-gray-400">Proof of your progress</p>
        <h1 className="text-3xl font-black tracking-tight text-white">Wins 🏆</h1>
      </header>

      <div className="grid grid-cols-3 gap-2 text-center">
        <StatTile value={achievements.length} label="Total wins" />
        <StatTile value={stats.thisMonth} label="This month" />
        <StatTile value={stats.xp} label="XP from wins" />
      </div>

      <button className="btn-primary w-full py-3.5 text-base" onClick={() => setForm({ win: null })}>
        <Plus size={20} /> Log a win
      </button>

      {achievements.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={exportBrag}>
            <FileDown size={16} /> Brag document
          </button>
          <button className="btn-ghost" onClick={copyCv}>
            <FileText size={16} /> Copy CV bullets
          </button>
        </div>
      )}

      {achievements.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          <button onClick={() => setFilter('all')} className={`chip shrink-0 px-3.5 py-1.5 text-sm ${filter === 'all' ? 'bg-white text-black' : ''}`}>
            All {achievements.length}
          </button>
          {TEMPLATES.filter((t) => stats.counts.get(t.type)).map((t) => (
            <button
              key={t.type}
              onClick={() => setFilter(t.type)}
              className={`chip shrink-0 px-3.5 py-1.5 text-sm ${filter === t.type ? 'bg-white text-black' : ''}`}
            >
              {t.emoji} {t.label} {stats.counts.get(t.type)}
            </button>
          ))}
        </div>
      )}

      {achievements.length === 0 ? (
        <Empty
          emoji="🏆"
          title="Your trophy shelf is empty"
          hint="Every project, certificate, contest and new skill counts. Log them here and export a CV or LinkedIn post in one tap."
        />
      ) : (
        <div className="space-y-3">
          {shown.map((a) => (
            <WinCard key={a.id} win={a} onEdit={() => setForm({ win: a })} />
          ))}
        </div>
      )}

      {form && <WinForm win={form.win} onClose={() => setForm(null)} />}
    </div>
  )
}

function StatTile({ value, label }: { value: number; label: string }) {
  return (
    <div className="card px-2 py-3">
      <div className="text-2xl font-black text-white">{value}</div>
      <div className="text-[11px] text-gray-400">{label}</div>
    </div>
  )
}

const isUrl = (s: string) => /^https?:\/\//i.test(s)
const niceDate = (key: string) => fromKey(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function WinCard({ win, onEdit }: { win: Achievement; onEdit: () => void }) {
  const [open, setOpen] = useState(false)
  const deleteAchievement = useStore((s) => s.deleteAchievement)
  const tpl = TEMPLATE_BY_TYPE[win.type]
  const filled = tpl.fields.filter((f) => win.fields[f.key]?.trim())

  const copy = async (text: string, what: string) => {
    toast((await copyText(text)) ? `📋 ${what} copied` : 'Could not copy', 'info')
  }
  const remove = () => {
    if (confirm(`Delete "${win.title}"? Its ${tpl.xp} XP will be removed too.`)) deleteAchievement(win.id)
  }

  return (
    <div className="card relative overflow-hidden pl-5">
      <div className={`absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b ${tpl.gradient}`} />
      <button className="flex w-full items-start gap-3 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tpl.gradient} text-2xl shadow-lg`}>
          {tpl.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p dir="auto" className="font-bold text-white">
            {win.title}
          </p>
          <p className="text-xs text-gray-400">
            {tpl.label} · {niceDate(win.date)} · <span className="text-amber-300">+{tpl.xp} XP</span>
          </p>
        </div>
        <ChevronDown size={18} className={`mt-1 shrink-0 text-gray-500 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-4 animate-rise space-y-3">
          {filled.length > 0 && (
            <dl className="space-y-2 rounded-2xl bg-black/20 p-3 text-sm">
              {filled.map((f) => {
                const val = win.fields[f.key].trim()
                return (
                  <div key={f.key}>
                    <dt className="text-xs font-semibold text-gray-500">{f.label}</dt>
                    <dd dir="auto" className="break-words whitespace-pre-line text-gray-200">
                      {isUrl(val) ? (
                        <a href={val} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-violet-300 underline">
                          {val.replace(/^https?:\/\//, '')} <ExternalLink size={12} />
                        </a>
                      ) : (
                        val
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost" onClick={() => copy(linkedInPost(win), 'LinkedIn post')}>
              <Share2 size={15} /> LinkedIn post
            </button>
            <button className="btn-ghost" onClick={() => copy(cvLine(win), 'CV line')}>
              <ClipboardCopy size={15} /> CV line
            </button>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={onEdit}>
              <Pencil size={15} /> Edit
            </button>
            <button className="btn-danger" onClick={remove} aria-label="Delete win">
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function WinForm({ win, onClose }: { win: Achievement | null; onClose: () => void }) {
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
    const clean = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v))
    if (win) updateAchievement(win.id, { title: title.trim(), date: date || todayKey(), fields: clean })
    else addAchievement({ type, title: title.trim(), date: date || todayKey(), fields: clean })
    onClose()
  }

  if (!tpl) {
    return (
      <Modal open onClose={onClose} title="What did you achieve? 🎉">
        <div className="grid grid-cols-2 gap-2.5">
          {TEMPLATES.map((t) => (
            <TemplateTile key={t.type} tpl={t} onPick={() => setType(t.type)} />
          ))}
        </div>
      </Modal>
    )
  }

  return (
    <Modal open onClose={onClose} title={win ? 'Edit win' : `${tpl.emoji} New ${tpl.label.toLowerCase()}`}>
      <form onSubmit={submit} className="space-y-4">
        {!win && (
          <button type="button" className="text-sm font-semibold text-violet-300" onClick={() => setType(null)}>
            ← Pick another type
          </button>
        )}
        <Field label={tpl.titleLabel}>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={tpl.titlePlaceholder} autoFocus dir="auto" />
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
        <button className="btn-primary w-full py-3" disabled={!title.trim()}>
          {win ? 'Save changes' : `Log it · +${tpl.xp} XP 🚀`}
        </button>
      </form>
    </Modal>
  )
}

function TemplateTile({ tpl, onPick }: { tpl: TemplateDef; onPick: () => void }) {
  return (
    <button
      onClick={onPick}
      className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-3.5 text-left transition hover:bg-white/10 active:scale-95"
    >
      <div className={`absolute -top-6 -right-6 h-16 w-16 rounded-full bg-gradient-to-br ${tpl.gradient} opacity-40 blur-xl transition group-hover:opacity-70`} />
      <div className="text-3xl">{tpl.emoji}</div>
      <div className="mt-2 font-bold text-white">{tpl.label}</div>
      <div className="text-xs font-semibold text-amber-300">+{tpl.xp} XP</div>
    </button>
  )
}

import { useMemo, useState } from 'react'
import { ChevronDown, ClipboardCopy, ExternalLink, FileDown, FileText, Pencil, Plus, Share2, Trash2 } from 'lucide-react'
import type { Achievement, AchievementType } from '../types'
import { useStore } from '../store'
import { toast } from '../ui'
import { fromKey, todayKey } from '../lib/dates'
import { TEMPLATES, TEMPLATE_BY_TYPE } from '../lib/templates'
import { bragDocument, copyText, cvBullets, cvLine, downloadFile, linkedInPost } from '../lib/export'
import { Empty, PageHeader } from '../components/ui'
import { WinForm } from '../components/WinForm'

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
    <div className="space-y-4">
      <PageHeader kicker="Proof of your progress" title="Wins 🏆" />

      <div className="card grid grid-cols-3 divide-x divide-line py-3 text-center">
        <Stat value={achievements.length} label="Total wins" />
        <Stat value={stats.thisMonth} label="This month" />
        <Stat value={stats.xp} label="XP earned" />
      </div>

      <button className="btn-primary w-full" onClick={() => setForm({ win: null })}>
        <Plus size={20} /> Log a win
      </button>

      {achievements.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-ghost" onClick={exportBrag}>
              <FileDown size={18} /> Brag document
            </button>
            <button className="btn-ghost" onClick={copyCv}>
              <FileText size={18} /> CV bullets
            </button>
          </div>

          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            <button onClick={() => setFilter('all')} className={`chip shrink-0 ${filter === 'all' ? 'chip-on' : ''}`}>
              All · {achievements.length}
            </button>
            {TEMPLATES.filter((t) => stats.counts.get(t.type)).map((t) => (
              <button key={t.type} onClick={() => setFilter(t.type)} className={`chip shrink-0 ${filter === t.type ? 'chip-on' : ''}`}>
                {t.emoji} {t.label} · {stats.counts.get(t.type)}
              </button>
            ))}
          </div>
        </>
      )}

      {achievements.length === 0 ? (
        <Empty
          emoji="🏆"
          title="Your trophy shelf is empty"
          hint="Every project, certificate, contest and new skill counts. Log it here, then turn it into a CV line or LinkedIn post in one tap."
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

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="text-2xl font-bold text-fg">{value}</div>
      <div className="text-[13px] text-muted">{label}</div>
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
    <div className="card">
      <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${tpl.gradient} text-2xl`}>{tpl.emoji}</span>
        <div className="min-w-0 flex-1">
          <p dir="auto" className="text-[17px] leading-snug font-semibold text-fg">
            {win.title}
          </p>
          <p className="text-[13px] text-muted">
            {tpl.label} · {niceDate(win.date)} · <span className="font-semibold text-xp">+{tpl.xp} XP</span>
          </p>
        </div>
        <ChevronDown size={20} className={`shrink-0 text-subtle transition ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-4 animate-rise space-y-3">
          {filled.length > 0 && (
            <dl className="space-y-2.5 rounded-2xl bg-surface-2 p-3.5">
              {filled.map((f) => {
                const val = win.fields[f.key].trim()
                return (
                  <div key={f.key}>
                    <dt className="text-[13px] text-muted">{f.label}</dt>
                    <dd dir="auto" className="text-base break-words whitespace-pre-line text-fg">
                      {isUrl(val) ? (
                        <a href={val} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent underline">
                          {val.replace(/^https?:\/\//, '')} <ExternalLink size={13} />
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
              <Share2 size={16} /> LinkedIn post
            </button>
            <button className="btn-ghost" onClick={() => copy(cvLine(win), 'CV line')}>
              <ClipboardCopy size={16} /> CV line
            </button>
          </div>
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={onEdit}>
              <Pencil size={16} /> Edit
            </button>
            <button className="btn-danger" onClick={remove} aria-label="Delete win">
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

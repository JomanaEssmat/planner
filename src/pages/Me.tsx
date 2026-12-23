import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Bell, Download, Plus, Share, SquarePlus, Trash2, Upload } from 'lucide-react'
import { parseBackup, snapshot, useStore } from '../store'
import { toast } from '../ui'
import { todayKey } from '../lib/dates'
import { bestStreak, levelInfo, totalXp } from '../lib/xp'
import { backupJson, downloadFile } from '../lib/export'
import { Field } from '../components/ui'

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function Me() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)
  const xpEvents = useStore((s) => s.xpEvents)
  const goals = useStore((s) => s.goals)
  const tasks = useStore((s) => s.tasks)
  const importData = useStore((s) => s.importData)
  const resetAll = useStore((s) => s.resetAll)
  const [quote, setQuote] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const stats = useMemo(() => {
    const xp = totalXp(xpEvents)
    return {
      lvl: levelInfo(xp),
      best: bestStreak(xpEvents),
      goalsDone: goals.filter((g) => g.completedAt).length,
      tasksDone: tasks.filter((t) => t.done).length,
    }
  }, [xpEvents, goals, tasks])

  const addQuote = (e: FormEvent) => {
    e.preventDefault()
    if (!quote.trim()) return
    updateSettings({ customQuotes: [...settings.customQuotes, quote.trim()] })
    setQuote('')
    toast('💬 Added to your motivation pool')
  }

  const exportBackup = () => {
    downloadFile(`levelup-backup-${todayKey()}.json`, backupJson(snapshot()), 'application/json')
    toast('💾 Backup downloaded')
  }

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const data = parseBackup(JSON.parse(await file.text()))
      if (!data) return toast('That file is not a Level Up backup', 'error')
      if (!confirm('Replace everything in the app with this backup?')) return
      importData(data)
      toast('✅ Backup restored')
    } catch {
      toast('Could not read that file', 'error')
    }
  }

  const reset = () => {
    if (confirm('Delete ALL goals, tasks, wins and XP? Download a backup first if you might want them back.') && confirm('Are you really sure?')) {
      resetAll()
      toast('Everything was reset')
    }
  }

  return (
    <div className="space-y-5">
      <header className="pt-2">
        <p className="text-sm text-gray-400">Profile & settings</p>
        <h1 className="text-3xl font-black tracking-tight text-white">Me 👤</h1>
      </header>

      <section className="card">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-3xl">
            {stats.lvl.emoji}
          </div>
          <div>
            <p className="text-xl font-black text-white">{settings.name || 'Future legend'}</p>
            <p className="text-sm text-violet-300">
              Level {stats.lvl.level} · {stats.lvl.title}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <MiniStat value={stats.best} label="Best streak" />
          <MiniStat value={stats.goalsDone} label="Goals done" />
          <MiniStat value={stats.tasksDone} label="Tasks done" />
        </div>
        <div className="mt-4">
          <Field label="Your name (for greetings)">
            <input className="input" value={settings.name} onChange={(e) => updateSettings({ name: e.target.value })} placeholder="Your name" dir="auto" />
          </Field>
        </div>
      </section>

      {!isStandalone() && (
        <section className="card border-sky-400/30 bg-sky-500/10">
          <h2 className="mb-2 font-bold text-white">📱 Install on your iPhone</h2>
          <ol className="space-y-2 text-sm text-gray-200">
            <li>
              1. Open this site in <b>Safari</b>
            </li>
            <li className="flex items-center gap-1">
              2. Tap <Share size={16} className="inline text-sky-300" /> <b>Share</b>
            </li>
            <li className="flex items-center gap-1">
              3. Tap <SquarePlus size={16} className="inline text-sky-300" /> <b>Add to Home Screen</b>
            </li>
          </ol>
          <p className="mt-2 text-xs text-gray-400">
            The installed app keeps its own data, separate from Safari. Add your goals inside the installed app, or move them with a backup.
          </p>
        </section>
      )}

      <section className="card">
        <h2 className="section-title">
          <span>💬 Motivation</span>
        </h2>
        <label className="flex items-center justify-between gap-3 py-1">
          <span className="text-sm text-gray-200">
            Arabic quotes <span dir="rtl">(عربي)</span>
          </span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-violet-500"
            checked={settings.showArabicQuotes}
            onChange={(e) => updateSettings({ showArabicQuotes: e.target.checked })}
          />
        </label>
        <p className="mt-3 mb-2 text-sm text-gray-400">Your own lines: they show up on the Today screen, and later in notifications.</p>
        <div className="space-y-1.5">
          {settings.customQuotes.map((q, i) => (
            <div key={i} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
              <span dir="auto" className="flex-1 text-sm text-gray-200">
                {q}
              </span>
              <button
                className="icon-btn h-7 w-7"
                onClick={() => updateSettings({ customQuotes: settings.customQuotes.filter((_, j) => j !== i) })}
                aria-label="Remove quote"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={addQuote} className="mt-2 flex gap-2">
          <input className="input py-2" value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="اكتب جملة تحفزك…" dir="auto" />
          <button className="btn-ghost shrink-0" disabled={!quote.trim()} aria-label="Add quote">
            <Plus size={18} />
          </button>
        </form>
      </section>

      <section className="card opacity-80">
        <h2 className="section-title">
          <span className="flex items-center gap-1.5">
            <Bell size={14} /> Notifications
          </span>
          <span className="chip text-[10px]">Phase 2</span>
        </h2>
        <ul className="space-y-1 text-sm text-gray-300">
          <li>☀️ Morning motivation + today's quests</li>
          <li>⏰ Deadline reminders</li>
          <li>🔥 "Your streak is about to break!" in the evening</li>
          <li>📝 Weekly review</li>
        </ul>
      </section>

      <section className="card">
        <h2 className="section-title">
          <span>💾 Backup</span>
        </h2>
        <p className="mb-3 text-sm text-gray-400">Your data lives on this device. Download a backup now and then to keep it safe.</p>
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost" onClick={exportBackup}>
            <Download size={16} /> Export
          </button>
          <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> Import
          </button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
      </section>

      <section className="card border-rose-500/20">
        <h2 className="section-title">
          <span className="text-rose-300">Danger zone</span>
        </h2>
        <button className="btn-danger w-full" onClick={reset}>
          <Trash2 size={16} /> Reset everything
        </button>
      </section>

      <p className="pb-2 text-center text-xs text-gray-500">Level Up 2027 · v0.1 · Phase 1 · made for me, by me ⚡</p>
    </div>
  )
}

function MiniStat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-black/20 py-2.5">
      <div className="text-lg font-bold text-white">{value}</div>
      <div className="text-[11px] text-gray-400">{label}</div>
    </div>
  )
}

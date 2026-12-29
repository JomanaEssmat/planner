import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Bell, Check, CloudOff, Download, ExternalLink, Plus, RefreshCw, Share, SquarePlus, Trash2, Upload } from 'lucide-react'
import { parseBackup, snapshot, useStore } from '../store'
import { ACCENTS, FONTS, usePrefs, type NotifyLanguage } from '../prefs'
import { toast } from '../ui'
import { todayKey } from '../lib/dates'
import { bestStreak, levelInfo, totalXp } from '../lib/xp'
import { backupJson, downloadFile } from '../lib/export'
import { buildSchedule } from '../lib/schedule'
import { isNative, notificationPermission, requestNotificationPermission, sendTestNotification } from '../lib/native'
import { resetDevice, syncNow, useSync } from '../lib/sync'
import { LINKS } from '../lib/links'
import { Chips, Field, PageHeader, Segmented } from '../components/ui'

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function Me() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)
  const xpEvents = useStore((s) => s.xpEvents)
  const goals = useStore((s) => s.goals)
  const tasks = useStore((s) => s.tasks)

  const stats = useMemo(
    () => ({
      lvl: levelInfo(totalXp(xpEvents)),
      best: bestStreak(xpEvents),
      goalsDone: goals.filter((g) => g.completedAt).length,
      tasksDone: tasks.filter((t) => t.done).length,
    }),
    [xpEvents, goals, tasks],
  )

  return (
    <div className="space-y-4">
      <PageHeader kicker="Profile & settings" title="Me" />

      <section className="card">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/15 text-3xl">{stats.lvl.emoji}</div>
          <div>
            <p className="text-xl font-bold text-fg">{settings.name || 'Future legend'}</p>
            <p className="text-[15px] text-muted">
              Level {stats.lvl.level} · {stats.lvl.title}
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-2xl bg-surface-2/70 py-3 text-center">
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

      <Appearance />
      <Notifications />
      <SyncSection />
      <Motivation />
      {!isNative() && !isStandalone() && <InstallHelp />}
      <Backup />

      <p className="pb-2 text-center text-[13px] text-subtle">Level Up 2027 · v0.2 · made for me, by me ⚡</p>
    </div>
  )
}

function Section({ title, icon, children, right }: { title: string; icon?: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="card">
      <h2 className="section-title">
        <span className="flex items-center gap-2">
          {icon}
          {title}
        </span>
        {right}
      </h2>
      {children}
    </section>
  )
}

function MiniStat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="text-xl font-bold text-fg">{value}</div>
      <div className="text-[13px] text-muted">{label}</div>
    </div>
  )
}

/* ------------------------------- Appearance -------------------------------- */

function Appearance() {
  const p = usePrefs()
  return (
    <Section title="Appearance">
      <div className="space-y-5">
        <div>
          <span className="label">Theme</span>
          <Segmented
            value={p.theme}
            onChange={(theme) => p.setPrefs({ theme })}
            options={[
              { value: 'system', label: 'Auto' },
              { value: 'light', label: '☀️ Light' },
              { value: 'dark', label: '🌙 Dark' },
            ]}
          />
        </div>

        <div>
          <span className="label">Colour</span>
          <div className="flex gap-3">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                onClick={() => p.setPrefs({ accent: a.id })}
                aria-label={a.label}
                className={`flex h-11 w-11 items-center justify-center rounded-full text-white transition active:scale-90 ${p.accent === a.id ? 'ring-4 ring-offset-2 ring-offset-surface' : ''}`}
                style={{ backgroundColor: a.hex, ['--tw-ring-color' as string]: `${a.hex}66` }}
              >
                {p.accent === a.id && <Check size={20} strokeWidth={3} />}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Font</span>
          <div className="grid grid-cols-2 gap-2">
            {FONTS.map((f) => (
              <button
                key={f.id}
                onClick={() => p.setPrefs({ font: f.id })}
                className={`rounded-2xl border p-3 text-left transition active:scale-[0.98] ${p.font === f.id ? 'border-accent bg-accent/10' : 'border-line bg-surface-2/60'}`}
                style={{ fontFamily: `${f.family}, system-ui` }}
              >
                <span className="block text-2xl text-fg">Aa أب</span>
                <span className="block text-[15px] font-semibold text-fg">{f.label}</span>
                <span className="block text-[13px] text-muted">{f.hint}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Text size</span>
          <Segmented
            value={p.textSize}
            onChange={(textSize) => p.setPrefs({ textSize })}
            options={[
              { value: 'normal', label: 'Normal' },
              { value: 'large', label: 'Large' },
            ]}
          />
        </div>
      </div>
    </Section>
  )
}

/* ------------------------------ Notifications ------------------------------ */

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function Notifications() {
  const notify = usePrefs((s) => s.notify)
  const setNotify = usePrefs((s) => s.setNotify)
  const data = useStore((s) => s) // re-render the preview when data changes
  const [perm, setPerm] = useState<'granted' | 'denied' | 'prompt'>('prompt')
  const native = isNative()

  useEffect(() => {
    if (native) void notificationPermission().then(setPerm)
  }, [native])

  const preview = useMemo(() => buildSchedule(snapshot(), notify).slice(0, 4), [notify, data.tasks, data.xpEvents, data.settings])

  const toggle = async () => {
    if (notify.enabled) return setNotify({ enabled: false })
    const ok = await requestNotificationPermission()
    setPerm(ok ? 'granted' : 'denied')
    if (ok) {
      setNotify({ enabled: true })
      toast('🔔 Notifications on')
    } else toast('Allow notifications in iPhone Settings → Level Up', 'error')
  }

  return (
    <Section title="Notifications" icon={<Bell size={18} />}>
      {native ? (
        <div className="space-y-5">
          <label className="flex min-h-12 items-center justify-between gap-3">
            <span className="text-base text-fg">Daily reminders & motivation</span>
            <Toggle on={notify.enabled} onClick={toggle} />
          </label>
          {perm === 'denied' && <p className="text-sm text-bad">Notifications are blocked. Turn them on in iPhone Settings → Level Up → Notifications.</p>}
          {notify.enabled && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="☀️ Morning">
                  <input type="time" className="input" value={notify.morning} onChange={(e) => setNotify({ morning: e.target.value })} />
                </Field>
                <Field label="🔥 Evening">
                  <input type="time" className="input" value={notify.evening} onChange={(e) => setNotify({ evening: e.target.value })} />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="📝 Weekly review">
                  <select className="input" value={notify.weeklyDay} onChange={(e) => setNotify({ weeklyDay: Number(e.target.value) })}>
                    {DAYS.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="at">
                  <input type="time" className="input" value={notify.weekly} onChange={(e) => setNotify({ weekly: e.target.value })} />
                </Field>
              </div>
              <div>
                <span className="label">Language</span>
                <Chips<NotifyLanguage>
                  value={notify.language}
                  onChange={(language) => setNotify({ language })}
                  options={[
                    { value: 'mix', label: 'Mix 🔀' },
                    { value: 'ar', label: 'عربي' },
                    { value: 'en', label: 'English' },
                  ]}
                />
              </div>
              <button className="btn-ghost w-full" onClick={() => void sendTestNotification().then(() => toast('Test arrives in 3 seconds. Lock your phone 🔒'))}>
                Send a test notification
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-2 text-[15px] text-muted">
          <p>
            Notifications work in the <b className="text-fg">iPhone app</b>. A website can't schedule them by itself. Here's a preview of the next ones:
          </p>
          <a className="inline-flex items-center gap-1 font-semibold text-accent" href={LINKS.iosRelease} target="_blank" rel="noreferrer">
            Get the iPhone app <ExternalLink size={14} />
          </a>
        </div>
      )}

      {(!native || notify.enabled) && preview.length > 0 && (
        <div className="mt-4 space-y-2">
          <span className="label">Coming up</span>
          {preview.map((n, i) => (
            <div key={i} className="rounded-2xl bg-surface-2 p-3">
              <div className="flex justify-between gap-2 text-[13px] text-muted">
                <span>⚡ Level Up</span>
                <span>{n.at.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</span>
              </div>
              <p dir="auto" className="font-semibold text-fg">
                {n.title}
              </p>
              <p dir="auto" className="text-[15px] text-muted">
                {n.body}
              </p>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onClick}
      className={`relative h-8 w-14 shrink-0 rounded-full transition ${on ? 'bg-ok' : 'bg-line'}`}
    >
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-7' : 'left-1'}`} />
    </button>
  )
}

/* ---------------------------------- Sync ----------------------------------- */

function timeAgo(iso: string | null): string {
  if (!iso) return 'never'
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000)
  if (s < 45) return 'just now'
  if (s < 3600) return `${Math.round(s / 60)} min ago`
  if (s < 86400) return `${Math.round(s / 3600)} h ago`
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function SyncSection() {
  const sync = useSync()
  const [repo, setRepo] = useState(sync.repo || LINKS.defaultDataRepo)
  const [token, setToken] = useState('')
  const [help, setHelp] = useState(false)
  const connected = !!sync.repo && !!sync.token
  const [, tick] = useState(0)

  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000)
    return () => clearInterval(t)
  }, [])

  const connect = async (e: FormEvent) => {
    e.preventDefault()
    if (!repo.includes('/') || !token.trim()) return
    sync.configure(repo, token)
    await syncNow()
    const s = useSync.getState()
    if (s.status === 'ok') {
      toast('☁️ Synced!')
      setToken('')
    } else {
      // First connection failed: go back to the form and show why.
      const error = s.error
      s.disconnect()
      useSync.setState({ error })
    }
  }

  return (
    <Section
      title="Sync"
      icon={connected ? <RefreshCw size={18} /> : <CloudOff size={18} />}
      right={connected && <span className={`text-sm font-medium ${sync.status === 'error' ? 'text-bad' : 'text-ok'}`}>{sync.status === 'error' ? 'Error' : 'On'}</span>}
    >
      {connected ? (
        <div className="space-y-3">
          <p className="text-[15px] text-muted">
            Synced with <b className="text-fg">{sync.repo}</b>
            <br />
            {sync.status === 'syncing' ? 'Syncing…' : `Last sync: ${timeAgo(sync.lastSyncAt)}`}
          </p>
          {sync.error && <p className="rounded-2xl bg-bad/10 p-3 text-[15px] text-bad">{sync.error}</p>}
          <div className="flex gap-2">
            <button className="btn-ghost flex-1" onClick={() => void syncNow()} disabled={sync.status === 'syncing'}>
              <RefreshCw size={16} className={sync.status === 'syncing' ? 'animate-spin' : ''} /> Sync now
            </button>
            <button className="btn-danger" onClick={() => confirm('Stop syncing on this device? Your data stays here and in the repo.') && sync.disconnect()}>
              Disconnect
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={connect} className="space-y-3">
          <p className="text-[15px] text-muted">Keep the iPhone and the laptop in sync through a private GitHub repo. Free, and only you can see it.</p>
          {sync.error && <p className="rounded-2xl bg-bad/10 p-3 text-[15px] text-bad">{sync.error}</p>}
          <Field label="Private repo">
            <input className="input" value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="username/planner-data" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </Field>
          <Field label="GitHub token">
            <input className="input" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
          </Field>
          <button className="btn-primary w-full" disabled={!repo.includes('/') || !token.trim() || sync.status === 'syncing'}>
            {sync.status === 'syncing' ? 'Connecting…' : 'Connect & sync'}
          </button>
          <button type="button" className="text-[15px] font-semibold text-accent" onClick={() => setHelp((h) => !h)}>
            {help ? 'Hide steps' : 'How do I get a token?'}
          </button>
          {help && (
            <ol className="list-decimal space-y-1.5 rounded-2xl bg-surface-2 p-4 pl-8 text-[15px] text-muted">
              <li>
                Open{' '}
                <a className="text-accent underline" href={LINKS.newToken} target="_blank" rel="noreferrer">
                  GitHub → Fine-grained tokens
                </a>
              </li>
              <li>Name: "Level Up sync", expiration: up to 1 year</li>
              <li>
                Repository access: <b className="text-fg">Only select repositories</b> → your private data repo
              </li>
              <li>
                Permissions → Repository → <b className="text-fg">Contents: Read and write</b>
              </li>
              <li>Generate, copy, paste it here. Do the same on each device (or reuse the same token).</li>
            </ol>
          )}
        </form>
      )}
    </Section>
  )
}

/* ------------------------------- Motivation -------------------------------- */

function Motivation() {
  const settings = useStore((s) => s.settings)
  const updateSettings = useStore((s) => s.updateSettings)
  const [quote, setQuote] = useState('')

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!quote.trim()) return
    updateSettings({ customQuotes: [...settings.customQuotes, quote.trim()] })
    setQuote('')
    toast('💬 Added to your motivation lines')
  }

  return (
    <Section title="Motivation">
      <label className="flex min-h-12 items-center justify-between gap-3">
        <span className="text-base text-fg">
          Arabic quotes on Today <span dir="rtl">(عربي)</span>
        </span>
        <Toggle on={settings.showArabicQuotes} onClick={() => updateSettings({ showArabicQuotes: !settings.showArabicQuotes })} />
      </label>
      <p className="mt-2 mb-2 text-[15px] text-muted">Your own lines show up on Today and in notifications.</p>
      <div className="space-y-2">
        {settings.customQuotes.map((q, i) => (
          <div key={i} className="flex items-center gap-2 rounded-2xl bg-surface-2 py-1 pr-1 pl-4">
            <span dir="auto" className="flex-1 text-base text-fg">
              {q}
            </span>
            <button className="icon-btn" onClick={() => updateSettings({ customQuotes: settings.customQuotes.filter((_, j) => j !== i) })} aria-label="Remove line">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
      </div>
      <form onSubmit={add} className="mt-2 flex gap-2">
        <input className="input" value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="اكتب جملة تحفزك…" dir="auto" />
        <button className="btn-ghost w-12 shrink-0 px-0" disabled={!quote.trim()} aria-label="Add line">
          <Plus size={20} />
        </button>
      </form>
    </Section>
  )
}

/* ------------------------------ Install & data ----------------------------- */

function InstallHelp() {
  return (
    <Section title="📱 Install on your iPhone">
      <ol className="space-y-2 text-base text-fg">
        <li>1. Open this site in Safari</li>
        <li className="flex items-center gap-1.5">
          2. Tap <Share size={18} className="text-accent" /> Share
        </li>
        <li className="flex items-center gap-1.5">
          3. Tap <SquarePlus size={18} className="text-accent" /> Add to Home Screen
        </li>
      </ol>
      <p className="mt-3 text-sm text-muted">The home-screen app has its own storage, separate from Safari. Turn on Sync above to share data between them.</p>
    </Section>
  )
}

function Backup() {
  const replaceData = useStore((s) => s.replaceData)
  const syncOn = useSync((s) => !!s.repo && !!s.token)
  const fileRef = useRef<HTMLInputElement>(null)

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
      replaceData(data)
      toast('✅ Backup restored')
    } catch {
      toast('Could not read that file', 'error')
    }
  }

  const reset = () => {
    const syncNote = syncOn ? ' This also turns off Sync here. The copy in your private repo and your other devices stay as they are.' : ''
    if (confirm(`Delete ALL goals, tasks, wins and XP on this device?${syncNote} Download a backup first if you might want them back.`) && confirm('Are you really sure?')) {
      resetDevice()
      toast('Everything was reset')
    }
  }

  return (
    <Section title="Backup">
      <p className="mb-3 text-[15px] text-muted">Download a copy of everything now and then, just in case.</p>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={exportBackup}>
          <Download size={18} /> Export
        </button>
        <button className="btn-ghost" onClick={() => fileRef.current?.click()}>
          <Upload size={18} /> Import
        </button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
      <button className="mt-4 w-full text-center text-[15px] font-medium text-bad" onClick={reset}>
        Reset everything…
      </button>
    </Section>
  )
}

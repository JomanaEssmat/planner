import { useMemo, useState, type FormEvent } from 'react'
import { ChevronRight, Plus, Shuffle } from 'lucide-react'
import { useStore } from '../store'
import { formatLong, greeting, TARGET_YEAR, todayKey, toKey, yearStatus } from '../lib/dates'
import { ARABIC_QUOTES, ENGLISH_QUOTES, quoteOfTheDay } from '../lib/quotes'
import { XpCard } from '../components/XpCard'
import { TaskRow } from '../components/TaskRow'
import { Heatmap } from '../components/Heatmap'
import { ProgressBar } from '../components/ui'
import type { Tab } from '../components/Nav'

export function Today({ go }: { go: (t: Tab) => void }) {
  const settings = useStore((s) => s.settings)
  const tasks = useStore((s) => s.tasks)
  const goals = useStore((s) => s.goals)
  const xpEvents = useStore((s) => s.xpEvents)
  const addTask = useStore((s) => s.addTask)
  const [quoteOffset, setQuoteOffset] = useState(0)
  const [title, setTitle] = useState('')
  const today = todayKey()

  const pool = useMemo(
    () => [...ENGLISH_QUOTES, ...(settings.showArabicQuotes ? ARABIC_QUOTES : []), ...settings.customQuotes],
    [settings.showArabicQuotes, settings.customQuotes],
  )
  const quote = quoteOfTheDay(pool, today, quoteOffset)

  const open = tasks
    .filter((t) => !t.done && t.date !== null && t.date <= today)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
  const doneToday = tasks.filter((t) => t.done && t.doneAt && toKey(new Date(t.doneAt)) === today)
  const totalToday = open.length + doneToday.length

  const activeGoals = goals
    .filter((g) => !g.completedAt)
    .map((g) => ({ g, p: g.milestones.length ? g.milestones.filter((m) => m.done).length / g.milestones.length : 0 }))
    .sort((a, b) => b.p - a.p)
    .slice(0, 3)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    addTask(t, today, null)
    setTitle('')
  }

  return (
    <div className="space-y-5">
      <header className="pt-2">
        <p className="text-sm text-gray-400">{formatLong()}</p>
        <h1 className="text-3xl font-black tracking-tight text-white">
          {greeting()}
          {settings.name ? `, ${settings.name}` : ''} 👋
        </h1>
      </header>

      <YearCard onPlan={() => go('plan')} />

      <XpCard />

      <button
        onClick={() => setQuoteOffset((o) => o + 1)}
        className="card group flex w-full items-start gap-3 text-left transition active:scale-[0.98]"
        aria-label="Show another quote"
      >
        <span className="text-2xl">💬</span>
        <p dir="auto" className="flex-1 text-lg leading-relaxed font-semibold text-white">
          {quote}
        </p>
        <Shuffle size={16} className="mt-1 shrink-0 text-gray-500 transition group-hover:text-gray-300" />
      </button>

      <section className="card">
        <div className="section-title">
          <span>⚔️ Today's quests</span>
          {totalToday > 0 && (
            <span className="text-xs normal-case text-gray-400">
              {doneToday.length}/{totalToday} done
            </span>
          )}
        </div>
        {totalToday > 0 && <ProgressBar value={doneToday.length / totalToday} className="mb-3" gradient="from-emerald-400 to-teal-400" />}

        <div className="space-y-2">
          {open.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
          {doneToday.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </div>

        {totalToday === 0 && (
          <p className="py-3 text-center text-sm text-gray-400">No quests yet. Add one small thing you can finish today 👇</p>
        )}
        {totalToday > 0 && open.length === 0 && (
          <p className="pt-3 text-center text-sm font-semibold text-emerald-300">All quests cleared! Legendary 🏆</p>
        )}

        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input className="input" placeholder="Add a quest for today…" value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" />
          <button className="btn-primary shrink-0 px-3.5" aria-label="Add quest" disabled={!title.trim()}>
            <Plus size={20} />
          </button>
        </form>
      </section>

      {activeGoals.length > 0 && (
        <section className="card">
          <button className="section-title w-full" onClick={() => go('plan')}>
            <span>🎯 Goal progress</span>
            <ChevronRight size={16} />
          </button>
          <div className="space-y-3">
            {activeGoals.map(({ g, p }) => (
              <div key={g.id}>
                <div className="mb-1 flex items-center justify-between gap-2 text-sm">
                  <span dir="auto" className="truncate font-semibold text-gray-100">
                    {g.emoji} {g.title}
                  </span>
                  <span className="text-xs text-gray-400">{Math.round(p * 100)}%</span>
                </div>
                <ProgressBar value={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div className="section-title">
          <span>🟩 Activity</span>
        </div>
        <Heatmap events={xpEvents} />
      </section>
    </div>
  )
}

function YearCard({ onPlan }: { onPlan: () => void }) {
  const st = yearStatus()
  if (st.mode === 'countdown') {
    return (
      <div className="card relative overflow-hidden border-violet-400/30 bg-gradient-to-br from-violet-600/30 to-fuchsia-600/10">
        <p className="text-xs font-bold uppercase tracking-wider text-violet-200">Countdown</p>
        <p className="mt-1 text-4xl font-black text-white">
          {st.daysLeft} day{st.daysLeft === 1 ? '' : 's'}
          <span className="text-lg font-bold text-violet-200"> until {TARGET_YEAR} ⏳</span>
        </p>
        <ProgressBar value={st.progressOfPrev} className="mt-3" gradient="from-violet-300 to-fuchsia-300" />
        <p className="mt-2 text-sm text-gray-300">
          {TARGET_YEAR - 1} is {Math.round(st.progressOfPrev * 100)}% done. Set your goals now and start Jan 1 at full speed.
        </p>
        <button className="btn-primary mt-3" onClick={onPlan}>
          Plan {TARGET_YEAR} <ChevronRight size={16} />
        </button>
      </div>
    )
  }
  if (st.mode === 'done') {
    return (
      <div className="card text-center">
        <p className="text-3xl">🎉</p>
        <p className="text-xl font-black text-white">{TARGET_YEAR} complete!</p>
        <p className="text-sm text-gray-400">Look at everything you did. Time for the next level.</p>
      </div>
    )
  }
  return (
    <div className="card">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">{TARGET_YEAR} progress</p>
          <p className="text-2xl font-black text-white">
            Day {st.dayOfYear} <span className="text-base font-semibold text-gray-400">/ {st.totalDays}</span>
          </p>
        </div>
        <p className="text-2xl font-black text-violet-300">{(st.percent * 100).toFixed(1)}%</p>
      </div>
      <ProgressBar value={st.percent} className="mt-3" />
      <p className="mt-2 text-sm text-gray-400">{st.totalDays - st.dayOfYear} days left. Make them count 💪</p>
    </div>
  )
}

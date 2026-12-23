import { useMemo, useState, type FormEvent } from 'react'
import { ChevronRight, Plus, RefreshCw } from 'lucide-react'
import { useStore } from '../store'
import { formatLong, greeting, TARGET_YEAR, todayKey, toKey, yearStatus } from '../lib/dates'
import { ARABIC_QUOTES, ENGLISH_QUOTES, quoteOfTheDay } from '../lib/quotes'
import { XpCard } from '../components/XpCard'
import { TaskRow } from '../components/tasks'
import { Heatmap } from '../components/Heatmap'
import { PageHeader, ProgressBar } from '../components/ui'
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

  const open = tasks.filter((t) => !t.done && t.date !== null && t.date <= today).sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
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
    <div className="space-y-4">
      <PageHeader kicker={formatLong()} title={`${greeting()}${settings.name ? `, ${settings.name}` : ''} 👋`} />

      <section className="card">
        <div className="section-title">
          <span>Today's quests</span>
          {totalToday > 0 && (
            <span className="text-[15px] font-medium text-muted">
              {doneToday.length} of {totalToday}
            </span>
          )}
        </div>
        {totalToday > 0 && <ProgressBar value={doneToday.length / totalToday} className="mb-3" color="bg-ok" />}

        <div className="space-y-2">
          {open.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
          {doneToday.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </div>

        {totalToday === 0 && <p className="py-2 text-[15px] text-muted">Nothing planned yet. Add one small thing you can finish today.</p>}
        {totalToday > 0 && open.length === 0 && <p className="pt-3 text-[15px] font-semibold text-ok">All done for today. Legendary! 🏆</p>}

        <form onSubmit={submit} className="mt-3 flex gap-2">
          <input className="input" placeholder="Add a quest for today" value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" />
          <button className="btn-primary w-12 shrink-0 px-0" aria-label="Add quest" disabled={!title.trim()}>
            <Plus size={22} />
          </button>
        </form>
      </section>

      <XpCard />

      <section className="card relative">
        <p dir="auto" className="pr-10 text-[19px] leading-relaxed font-medium text-fg">
          {quote}
        </p>
        <button className="icon-btn absolute top-3 right-3" onClick={() => setQuoteOffset((o) => o + 1)} aria-label="Show another quote">
          <RefreshCw size={18} />
        </button>
      </section>

      <YearCard onPlan={() => go('plan')} />

      {activeGoals.length > 0 && (
        <section className="card">
          <button className="section-title w-full" onClick={() => go('plan')}>
            <span>Goals</span>
            <ChevronRight size={20} className="text-subtle" />
          </button>
          <div className="space-y-4">
            {activeGoals.map(({ g, p }) => (
              <div key={g.id}>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span dir="auto" className="truncate text-base text-fg">
                    {g.emoji} {g.title}
                  </span>
                  <span className="text-sm text-muted">{Math.round(p * 100)}%</span>
                </div>
                <ProgressBar value={p} />
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <div className="section-title">
          <span>Activity</span>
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
      <section className="card">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[15px] text-muted">Countdown to {TARGET_YEAR}</p>
            <p className="text-3xl font-bold text-fg">
              {st.daysLeft} day{st.daysLeft === 1 ? '' : 's'} ⏳
            </p>
          </div>
          <button className="btn-ghost" onClick={onPlan}>
            Plan it <ChevronRight size={18} />
          </button>
        </div>
        <ProgressBar value={st.progressOfPrev} className="mt-3" />
        <p className="mt-2 text-sm text-muted">
          {TARGET_YEAR - 1} is {Math.round(st.progressOfPrev * 100)}% done. Set your goals now and start January at full speed.
        </p>
      </section>
    )
  }
  if (st.mode === 'done') {
    return (
      <section className="card text-center">
        <p className="text-3xl">🎉</p>
        <p className="text-xl font-bold text-fg">{TARGET_YEAR} complete!</p>
        <p className="text-[15px] text-muted">Look at everything you did. Time for the next level.</p>
      </section>
    )
  }
  return (
    <section className="card">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-[15px] text-muted">{TARGET_YEAR}</p>
          <p className="text-2xl font-bold text-fg">
            Day {st.dayOfYear} <span className="text-base font-medium text-muted">of {st.totalDays}</span>
          </p>
        </div>
        <p className="text-2xl font-bold text-accent">{(st.percent * 100).toFixed(1)}%</p>
      </div>
      <ProgressBar value={st.percent} className="mt-3" />
      <p className="mt-2 text-sm text-muted">{st.totalDays - st.dayOfYear} days left. Make them count 💪</p>
    </section>
  )
}

import { useMemo, useState, type FormEvent } from 'react'
import { Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Goal, Quarter, Task } from '../types'
import { useStore } from '../store'
import { currentQuarter, formatDay, TARGET_YEAR, todayKey } from '../lib/dates'
import { XP } from '../lib/xp'
import { haptic } from '../lib/native'
import { CATEGORY_BY_ID, QUARTERS } from '../lib/goals'
import { Empty, Field, PageHeader, ProgressBar, Segmented } from '../components/ui'
import { TaskForm, TaskRow } from '../components/tasks'
import { GoalForm } from '../components/GoalForm'

export function Plan() {
  const [view, setView] = useState<'goals' | 'tasks'>('goals')
  return (
    <div className="space-y-4">
      <PageHeader kicker="Your roadmap" title={`${TARGET_YEAR} Plan`} />
      <VisionCard />
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: 'goals', label: 'Goals' },
          { value: 'tasks', label: 'Tasks' },
        ]}
      />
      {view === 'goals' ? <GoalsView /> : <TasksView />}
    </div>
  )
}

/* ---------------------------------- Vision --------------------------------- */

function VisionCard() {
  const vision = useStore((s) => s.vision)
  const setVision = useStore((s) => s.setVision)
  const [editing, setEditing] = useState(false)
  const [word, setWord] = useState('')
  const [statement, setStatement] = useState('')

  const startEdit = () => {
    setWord(vision.word)
    setStatement(vision.statement)
    setEditing(true)
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    setVision({ word: word.trim(), statement: statement.trim() })
    setEditing(false)
  }

  if (editing) {
    return (
      <form onSubmit={save} className="card space-y-4">
        <Field label="Word of the year">
          <input className="input" value={word} onChange={(e) => setWord(e.target.value)} placeholder="Discipline, Build, Focus…" dir="auto" />
        </Field>
        <Field label={`My ${TARGET_YEAR} vision`}>
          <textarea className="input min-h-28" value={statement} onChange={(e) => setStatement(e.target.value)} placeholder={`By December ${TARGET_YEAR} I will be…`} dir="auto" />
        </Field>
        <div className="flex gap-2">
          <button className="btn-primary flex-1">Save</button>
          <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    )
  }

  if (!vision.word && !vision.statement) {
    return (
      <button onClick={startEdit} className="card w-full border-dashed text-left transition active:scale-[0.98]">
        <p className="text-[17px] font-semibold text-fg">✨ Write your {TARGET_YEAR} vision</p>
        <p className="text-[15px] text-muted">Who do you want to be by December? Pick one word to guide the year.</p>
      </button>
    )
  }

  return (
    <section className="card relative">
      <button className="icon-btn absolute top-3 right-3" onClick={startEdit} aria-label="Edit vision">
        <Pencil size={18} />
      </button>
      {vision.word && (
        <>
          <p className="text-sm text-muted">Word of the year</p>
          <p dir="auto" className="mb-2 text-3xl font-bold text-accent">
            {vision.word}
          </p>
        </>
      )}
      {vision.statement && (
        <p dir="auto" className="pr-8 text-base whitespace-pre-line text-fg">
          {vision.statement}
        </p>
      )}
    </section>
  )
}

/* ---------------------------------- Goals ---------------------------------- */

function goalProgress(g: Goal) {
  const done = g.milestones.filter((m) => m.done).length
  return { done, total: g.milestones.length, p: g.milestones.length ? done / g.milestones.length : 0 }
}

function GoalsView() {
  const goals = useStore((s) => s.goals)
  const [filter, setFilter] = useState<Quarter | 'all'>('all')
  const [form, setForm] = useState<{ goal: Goal | null } | null>(null)

  const shown = goals.filter((g) => filter === 'all' || g.quarter === filter).sort((a, b) => Number(!!a.completedAt) - Number(!!b.completedAt))
  const completed = goals.filter((g) => g.completedAt).length
  const nowQ = new Date().getFullYear() === TARGET_YEAR ? currentQuarter() : null

  return (
    <div className="space-y-4">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {(['all', ...QUARTERS.map((q) => q.id)] as const).map((q) => (
          <button key={q} onClick={() => setFilter(q)} className={`chip shrink-0 ${filter === q ? 'chip-on' : ''}`}>
            {q === 'all' ? 'All' : q === 'Year' ? 'Whole year' : q}
            {q === nowQ && ' · now'}
          </button>
        ))}
      </div>

      {goals.length > 0 && (
        <p className="text-[15px] text-muted">
          {completed} of {goals.length} goals completed
        </p>
      )}

      {shown.length === 0 ? (
        <Empty emoji="🎯" title={goals.length === 0 ? 'No goals yet' : 'No goals here'} hint="Pick 3 to 5 big goals for the year and split each into small milestones.">
          <button className="btn-primary" onClick={() => setForm({ goal: null })}>
            <Plus size={18} /> New goal
          </button>
        </Empty>
      ) : (
        <>
          <div className="space-y-3">
            {shown.map((g) => (
              <GoalCard key={g.id} goal={g} onEdit={() => setForm({ goal: g })} />
            ))}
          </div>
          <button className="btn-ghost w-full" onClick={() => setForm({ goal: null })}>
            <Plus size={18} /> New goal
          </button>
        </>
      )}

      {form && <GoalForm goal={form.goal} onClose={() => setForm(null)} />}
    </div>
  )
}

function GoalCard({ goal, onEdit }: { goal: Goal; onEdit: () => void }) {
  const [open, setOpen] = useState(false)
  const [msTitle, setMsTitle] = useState('')
  const tasks = useStore((s) => s.tasks)
  const toggleMilestone = useStore((s) => s.toggleMilestone)
  const addMilestone = useStore((s) => s.addMilestone)
  const deleteMilestone = useStore((s) => s.deleteMilestone)
  const deleteGoal = useStore((s) => s.deleteGoal)
  const { done, total, p } = goalProgress(goal)
  const cat = CATEGORY_BY_ID[goal.category]
  const linked = useMemo(() => tasks.filter((t) => t.goalId === goal.id), [tasks, goal.id])
  const isDone = !!goal.completedAt

  const submitMs = (e: FormEvent) => {
    e.preventDefault()
    if (!msTitle.trim()) return
    addMilestone(goal.id, msTitle.trim())
    setMsTitle('')
  }
  const remove = () => {
    if (confirm(`Delete "${goal.title}"? The XP it earned will be removed too.`)) deleteGoal(goal.id)
  }

  return (
    <div className={`card ${isDone ? 'border-amber-400/50' : ''}`}>
      <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-surface-2 text-2xl">{goal.emoji}</span>
        <div className="min-w-0 flex-1">
          <p dir="auto" className="text-[17px] leading-snug font-semibold text-fg">
            {goal.title}
          </p>
          <p className="mt-0.5 text-[13px] text-muted">
            {cat.emoji} {cat.label} · {goal.quarter === 'Year' ? 'Whole year' : goal.quarter}
            {isDone && ' · 🏆 Completed'}
          </p>
        </div>
        <ChevronDown size={20} className={`shrink-0 text-subtle transition ${open ? 'rotate-180' : ''}`} />
      </button>

      <div className="mt-3 flex items-center gap-3">
        <ProgressBar value={p} color={isDone ? 'bg-amber-400' : 'bg-accent'} />
        <span className="shrink-0 text-sm text-muted">
          {done}/{total}
        </span>
      </div>

      {open && (
        <div className="mt-4 animate-rise space-y-3">
          {goal.why && (
            <p dir="auto" className="rounded-2xl bg-surface-2 p-3 text-[15px] text-muted">
              💡 {goal.why}
            </p>
          )}

          <div>
            {goal.milestones.map((m) => (
              <div key={m.id} className="flex items-center gap-1 border-b border-line last:border-b-0">
                <button
                  onClick={() => {
                    haptic(m.done ? 'light' : 'success')
                    toggleMilestone(goal.id, m.id)
                  }}
                  aria-label={m.done ? 'Mark milestone as not done' : 'Mark milestone as done'}
                  className="flex min-h-12 flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                      m.done ? 'border-accent bg-accent text-white' : 'border-subtle/60'
                    }`}
                  >
                    {m.done && <Check size={14} strokeWidth={3} className="animate-pop" />}
                  </span>
                  <span dir="auto" className={`flex-1 text-base ${m.done ? 'text-subtle line-through' : 'text-fg'}`}>
                    {m.title}
                  </span>
                  {!m.done && <span className="text-[13px] font-semibold text-xp">+{XP.milestone}</span>}
                </button>
                <button className="icon-btn" onClick={() => deleteMilestone(goal.id, m.id)} aria-label="Delete milestone">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={submitMs} className="flex gap-2">
            <input className="input" placeholder="Add a milestone" value={msTitle} onChange={(e) => setMsTitle(e.target.value)} dir="auto" />
            <button className="btn-ghost w-12 shrink-0 px-0" disabled={!msTitle.trim()} aria-label="Add milestone">
              <Plus size={20} />
            </button>
          </form>

          {!isDone && total > 0 && <p className="text-sm text-muted">Finish every milestone for a +{XP.goalComplete} XP bonus 🏆</p>}
          {linked.length > 0 && (
            <p className="text-sm text-muted">
              {linked.filter((t) => t.done).length} of {linked.length} linked tasks done
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button className="btn-ghost flex-1" onClick={onEdit}>
              <Pencil size={16} /> Edit
            </button>
            <button className="btn-danger" onClick={remove} aria-label="Delete goal">
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------- Tasks ---------------------------------- */

function TasksView() {
  const tasks = useStore((s) => s.tasks)
  const today = todayKey()
  const [showDone, setShowDone] = useState(false)

  const groups = useMemo(() => {
    const open = tasks.filter((t) => !t.done)
    const byDate = (a: Task, b: Task) => (a.date ?? '').localeCompare(b.date ?? '')
    const upcoming = open.filter((t) => t.date && t.date > today).sort(byDate)
    const upcomingByDay = new Map<string, Task[]>()
    for (const t of upcoming) upcomingByDay.set(t.date!, [...(upcomingByDay.get(t.date!) ?? []), t])
    return {
      overdue: open.filter((t) => t.date && t.date < today).sort(byDate),
      today: open.filter((t) => t.date === today),
      upcomingByDay: [...upcomingByDay.entries()],
      someday: open.filter((t) => t.date === null),
      done: tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')),
    }
  }, [tasks, today])

  return (
    <div className="space-y-5">
      <section className="card">
        <TaskForm />
      </section>

      {tasks.length === 0 && <Empty emoji="✅" title="No tasks yet" hint="Give tasks a date and link them to a goal. Each one done = +10 XP." />}

      <TaskGroup title="Overdue" tasks={groups.overdue} showDate tone="text-bad" />
      <TaskGroup title="Today" tasks={groups.today} />
      {groups.upcomingByDay.map(([day, list]) => (
        <TaskGroup key={day} title={formatDay(day)} tasks={list} />
      ))}
      <TaskGroup title="Someday" tasks={groups.someday} />

      {groups.done.length > 0 && (
        <section>
          <button className="section-title w-full" onClick={() => setShowDone((v) => !v)}>
            <span className="text-muted">Completed ({groups.done.length})</span>
            <ChevronDown size={20} className={`text-subtle transition ${showDone ? 'rotate-180' : ''}`} />
          </button>
          {showDone && (
            <div className="space-y-2">
              {groups.done.slice(0, 30).map((t) => (
                <TaskRow key={t.id} task={t} showDate />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}

function TaskGroup({ title, tasks, showDate = false, tone = 'text-fg' }: { title: string; tasks: Task[]; showDate?: boolean; tone?: string }) {
  if (tasks.length === 0) return null
  return (
    <section>
      <h3 className="section-title">
        <span className={tone}>{title}</span>
        <span className="text-sm font-medium text-muted">{tasks.length}</span>
      </h3>
      <div className="space-y-2">
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} showDate={showDate} />
        ))}
      </div>
    </section>
  )
}

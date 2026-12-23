import { useMemo, useState, type FormEvent } from 'react'
import { Check, ChevronDown, Lightbulb, Pencil, Plus, Trash2 } from 'lucide-react'
import type { Category, Goal, Quarter, Task } from '../types'
import { useStore } from '../store'
import { addDays, currentQuarter, formatDay, TARGET_YEAR, todayKey } from '../lib/dates'
import { XP } from '../lib/xp'
import { CATEGORIES, CATEGORY_BY_ID, GOAL_EMOJIS, GOAL_IDEAS, QUARTERS } from '../lib/goals'
import { Empty, Field, Modal, ProgressBar, Segmented } from '../components/ui'
import { TaskRow } from '../components/TaskRow'

export function Plan() {
  const [view, setView] = useState<'goals' | 'tasks'>('goals')
  return (
    <div className="space-y-5">
      <header className="pt-2">
        <p className="text-sm text-gray-400">Your roadmap</p>
        <h1 className="text-3xl font-black tracking-tight text-white">{TARGET_YEAR} Plan 🗺️</h1>
      </header>
      <VisionCard />
      <Segmented
        value={view}
        onChange={setView}
        options={[
          { value: 'goals', label: '🎯 Goals' },
          { value: 'tasks', label: '✅ Tasks' },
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
      <form onSubmit={save} className="card space-y-3">
        <Field label="Word of the year">
          <input className="input" value={word} onChange={(e) => setWord(e.target.value)} placeholder="Discipline, Build, Focus…" dir="auto" />
        </Field>
        <Field label={`My ${TARGET_YEAR} vision`}>
          <textarea
            className="input min-h-28"
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            placeholder={`By December ${TARGET_YEAR} I will be…`}
            dir="auto"
          />
        </Field>
        <div className="flex gap-2">
          <button className="btn-primary flex-1">Save vision</button>
          <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    )
  }

  if (!vision.word && !vision.statement) {
    return (
      <button onClick={startEdit} className="card w-full border-dashed border-violet-400/40 text-left transition active:scale-[0.98]">
        <p className="text-lg font-bold text-white">✨ Write your {TARGET_YEAR} vision</p>
        <p className="text-sm text-gray-400">Who do you want to be by December? Pick one word to guide the year.</p>
      </button>
    )
  }

  return (
    <div className="card relative overflow-hidden bg-gradient-to-br from-fuchsia-600/20 to-violet-600/10">
      <button className="icon-btn absolute top-3 right-3" onClick={startEdit} aria-label="Edit vision">
        <Pencil size={16} />
      </button>
      {vision.word && (
        <>
          <p className="text-xs font-bold uppercase tracking-wider text-fuchsia-200">Word of the year</p>
          <p dir="auto" className="mb-2 bg-gradient-to-r from-amber-200 to-pink-300 bg-clip-text text-3xl font-black text-transparent">
            {vision.word}
          </p>
        </>
      )}
      {vision.statement && (
        <p dir="auto" className="whitespace-pre-line pr-8 text-gray-200">
          {vision.statement}
        </p>
      )}
    </div>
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

  const shown = goals
    .filter((g) => filter === 'all' || g.quarter === filter)
    .sort((a, b) => Number(!!a.completedAt) - Number(!!b.completedAt))
  const completed = goals.filter((g) => g.completedAt).length

  return (
    <div className="space-y-4">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {(['all', ...QUARTERS.map((q) => q.id)] as const).map((q) => (
          <button
            key={q}
            onClick={() => setFilter(q)}
            className={`chip shrink-0 px-3.5 py-1.5 text-sm ${filter === q ? 'bg-white text-black' : ''}`}
          >
            {q === 'all' ? 'All' : q === 'Year' ? 'Whole year' : q}
            {q === currentQuarter() && new Date().getFullYear() === TARGET_YEAR && ' • now'}
          </button>
        ))}
      </div>

      {goals.length > 0 && (
        <p className="text-sm text-gray-400">
          🏆 {completed} of {goals.length} goals completed
        </p>
      )}

      <button className="btn-primary w-full py-3" onClick={() => setForm({ goal: null })}>
        <Plus size={18} /> New goal
      </button>

      {shown.length === 0 ? (
        <Empty
          emoji="🎯"
          title={goals.length === 0 ? 'No goals yet' : 'No goals in this quarter'}
          hint="Break the year into a few big goals, each with small milestones. Tap “New goal” for ideas."
        />
      ) : (
        <div className="space-y-3">
          {shown.map((g) => (
            <GoalCard key={g.id} goal={g} onEdit={() => setForm({ goal: g })} />
          ))}
        </div>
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
    <div className={`card ${isDone ? 'border-amber-300/40 bg-gradient-to-br from-amber-400/10 to-transparent' : ''}`}>
      <button className="flex w-full items-start gap-3 text-left" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/5 text-2xl">{goal.emoji}</span>
        <div className="min-w-0 flex-1">
          <p dir="auto" className={`font-bold ${isDone ? 'text-amber-200' : 'text-white'}`}>
            {goal.title}
          </p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            <span className={`chip ${cat.color}`}>
              {cat.emoji} {cat.label}
            </span>
            <span className="chip">{goal.quarter === 'Year' ? 'Whole year' : goal.quarter}</span>
            {isDone && <span className="chip bg-amber-400/20 text-amber-200">🏆 Completed</span>}
          </div>
        </div>
        <ChevronDown size={18} className={`mt-1 shrink-0 text-gray-500 transition ${open ? 'rotate-180' : ''}`} />
      </button>

      <div className="mt-3 flex items-center gap-3">
        <ProgressBar value={p} gradient={isDone ? 'from-amber-300 to-yellow-500' : undefined} />
        <span className="shrink-0 text-xs font-semibold text-gray-400">
          {done}/{total}
        </span>
      </div>

      {open && (
        <div className="mt-4 animate-rise space-y-3">
          {goal.why && (
            <p dir="auto" className="rounded-2xl bg-black/20 p-3 text-sm text-gray-300 italic">
              💡 {goal.why}
            </p>
          )}

          <div className="space-y-1.5">
            {goal.milestones.map((m) => (
              <div key={m.id} className="group flex items-center gap-3 rounded-xl px-1 py-1">
                <button
                  onClick={() => toggleMilestone(goal.id, m.id)}
                  aria-label={m.done ? 'Mark milestone as not done' : 'Mark milestone as done'}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition active:scale-75 ${
                    m.done ? 'border-violet-400 bg-violet-400 text-black' : 'border-white/25 hover:border-violet-400'
                  }`}
                >
                  {m.done && <Check size={14} strokeWidth={3} className="animate-pop" />}
                </button>
                <span dir="auto" className={`flex-1 text-sm ${m.done ? 'text-gray-500 line-through' : 'text-gray-200'}`}>
                  {m.title}
                </span>
                {!m.done && <span className="text-xs font-semibold text-amber-300/70">+{XP.milestone}</span>}
                <button
                  className="icon-btn h-7 w-7 opacity-50 group-hover:opacity-100"
                  onClick={() => deleteMilestone(goal.id, m.id)}
                  aria-label="Delete milestone"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={submitMs} className="flex gap-2">
            <input className="input py-2" placeholder="Add a milestone…" value={msTitle} onChange={(e) => setMsTitle(e.target.value)} dir="auto" />
            <button className="btn-ghost shrink-0" disabled={!msTitle.trim()} aria-label="Add milestone">
              <Plus size={18} />
            </button>
          </form>

          {!isDone && total > 0 && (
            <p className="text-xs text-gray-500">Finish every milestone for a +{XP.goalComplete} XP bonus 🏆</p>
          )}
          {linked.length > 0 && (
            <p className="text-xs text-gray-400">
              ✅ {linked.filter((t) => t.done).length}/{linked.length} linked tasks done
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button className="btn-ghost flex-1" onClick={onEdit}>
              <Pencil size={15} /> Edit
            </button>
            <button className="btn-danger" onClick={remove} aria-label="Delete goal">
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function GoalForm({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const addGoal = useStore((s) => s.addGoal)
  const updateGoal = useStore((s) => s.updateGoal)
  const [title, setTitle] = useState(goal?.title ?? '')
  const [emoji, setEmoji] = useState(goal?.emoji ?? '🎯')
  const [category, setCategory] = useState<Category>(goal?.category ?? 'career')
  const [quarter, setQuarter] = useState<Quarter>(goal?.quarter ?? 'Year')
  const [why, setWhy] = useState(goal?.why ?? '')
  const [milestones, setMilestones] = useState('')
  const [showIdeas, setShowIdeas] = useState(!goal)

  const pickIdea = (i: (typeof GOAL_IDEAS)[number]) => {
    setTitle(i.title)
    setEmoji(i.emoji)
    setCategory(i.category)
    setQuarter(i.quarter)
    setWhy(i.why)
    setMilestones(i.milestones.join('\n'))
    setShowIdeas(false)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const base = { title: title.trim(), emoji, category, quarter, why: why.trim() }
    if (goal) updateGoal(goal.id, base)
    else
      addGoal({
        ...base,
        milestones: milestones
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
      })
    onClose()
  }

  return (
    <Modal open onClose={onClose} title={goal ? 'Edit goal' : 'New goal'}>
      {showIdeas && (
        <div className="mb-5">
          <p className="label flex items-center gap-1">
            <Lightbulb size={14} /> Quick start: tap an idea
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {GOAL_IDEAS.map((i) => (
              <button
                key={i.title}
                type="button"
                onClick={() => pickIdea(i)}
                className="flex items-center gap-2 rounded-2xl bg-white/5 px-3 py-2.5 text-left text-sm text-gray-200 transition hover:bg-white/10 active:scale-95"
              >
                <span className="text-lg">{i.emoji}</span>
                {i.title}
              </button>
            ))}
          </div>
          <button type="button" className="mt-2 text-sm font-semibold text-violet-300" onClick={() => setShowIdeas(false)}>
            Or write my own →
          </button>
        </div>
      )}

      <form onSubmit={submit} className="space-y-4">
        <Field label="Goal">
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Land my first dev job"
            autoFocus={!showIdeas}
            dir="auto"
          />
        </Field>

        <div>
          <span className="label">Icon</span>
          <div className="flex flex-wrap gap-1.5">
            {GOAL_EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`h-10 w-10 rounded-xl text-xl transition active:scale-90 ${emoji === e ? 'bg-violet-500/40 ring-2 ring-violet-400' : 'bg-white/5'}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Category</span>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`chip px-3 py-1.5 text-sm ${category === c.id ? c.color + ' ring-1 ring-current' : ''}`}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">When</span>
          <div className="flex flex-wrap gap-1.5">
            {QUARTERS.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setQuarter(q.id)}
                className={`chip px-3 py-1.5 text-sm ${quarter === q.id ? 'bg-white text-black' : ''}`}
                title={q.hint}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        <Field label="Why does it matter?">
          <textarea className="input min-h-20" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Your reason keeps you going on hard days" dir="auto" />
        </Field>

        {!goal && (
          <Field label="Milestones (one per line)">
            <textarea
              className="input min-h-28"
              value={milestones}
              onChange={(e) => setMilestones(e.target.value)}
              placeholder={'Polish my CV\nBuild a portfolio\nApply to 50 companies'}
              dir="auto"
            />
          </Field>
        )}

        <button className="btn-primary w-full py-3" disabled={!title.trim()}>
          {goal ? 'Save changes' : 'Create goal 🎯'}
        </button>
      </form>
    </Modal>
  )
}

/* ---------------------------------- Tasks ---------------------------------- */

function TasksView() {
  const tasks = useStore((s) => s.tasks)
  const goals = useStore((s) => s.goals)
  const addTask = useStore((s) => s.addTask)
  const today = todayKey()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(today)
  const [someday, setSomeday] = useState(false)
  const [goalId, setGoalId] = useState('')
  const [showDone, setShowDone] = useState(false)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addTask(title.trim(), someday ? null : date || today, goalId || null)
    setTitle('')
  }

  const groups = useMemo(() => {
    const open = tasks.filter((t) => !t.done)
    const byDate = (a: { date: string | null }, b: { date: string | null }) => (a.date ?? '').localeCompare(b.date ?? '')
    const upcoming = open.filter((t) => t.date && t.date > today).sort(byDate)
    const upcomingByDay = new Map<string, typeof upcoming>()
    for (const t of upcoming) upcomingByDay.set(t.date!, [...(upcomingByDay.get(t.date!) ?? []), t])
    return {
      overdue: open.filter((t) => t.date && t.date < today).sort(byDate),
      today: open.filter((t) => t.date === today),
      upcomingByDay: [...upcomingByDay.entries()],
      someday: open.filter((t) => t.date === null),
      done: tasks.filter((t) => t.done).sort((a, b) => (b.doneAt ?? '').localeCompare(a.doneAt ?? '')),
    }
  }, [tasks, today])

  const quickDates = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
    { label: 'Next week', value: addDays(today, 7) },
  ]

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="card space-y-3">
        <input className="input" placeholder="What needs to be done?" value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" />
        <div className="flex flex-wrap gap-1.5">
          {quickDates.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => {
                setDate(q.value)
                setSomeday(false)
              }}
              className={`chip px-3 py-1.5 text-sm ${!someday && date === q.value ? 'bg-white text-black' : ''}`}
            >
              {q.label}
            </button>
          ))}
          <button type="button" onClick={() => setSomeday(true)} className={`chip px-3 py-1.5 text-sm ${someday ? 'bg-white text-black' : ''}`}>
            Someday
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            className="input py-2.5"
            value={someday ? '' : date}
            onChange={(e) => {
              setDate(e.target.value)
              setSomeday(false)
            }}
            aria-label="Due date"
          />
          <select className="input py-2.5" value={goalId} onChange={(e) => setGoalId(e.target.value)} aria-label="Link to goal">
            <option value="">No goal</option>
            {goals
              .filter((g) => !g.completedAt)
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.emoji} {g.title}
                </option>
              ))}
          </select>
        </div>
        <button className="btn-primary w-full" disabled={!title.trim()}>
          <Plus size={18} /> Add task
        </button>
      </form>

      {tasks.length === 0 && <Empty emoji="✅" title="No tasks yet" hint="Add tasks with a date and link them to a goal. Each one done = +10 XP." />}

      <TaskGroup title="🔥 Overdue" tasks={groups.overdue} showDate />
      <TaskGroup title="📅 Today" tasks={groups.today} />
      {groups.upcomingByDay.map(([day, list]) => (
        <TaskGroup key={day} title={formatDay(day)} tasks={list} />
      ))}
      <TaskGroup title="🌙 Someday" tasks={groups.someday} />

      {groups.done.length > 0 && (
        <section>
          <button className="section-title w-full" onClick={() => setShowDone((v) => !v)}>
            <span>✔️ Completed ({groups.done.length})</span>
            <ChevronDown size={16} className={`transition ${showDone ? 'rotate-180' : ''}`} />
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

function TaskGroup({ title, tasks, showDate = false }: { title: string; tasks: Task[]; showDate?: boolean }) {
  if (tasks.length === 0) return null
  return (
    <section>
      <h3 className="section-title">
        <span>{title}</span>
        <span className="text-xs">{tasks.length}</span>
      </h3>
      <div className="space-y-2">
        {tasks.map((t) => (
          <TaskRow key={t.id} task={t} showDate={showDate} />
        ))}
      </div>
    </section>
  )
}

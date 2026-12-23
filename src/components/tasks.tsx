import { useState, type FormEvent } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import type { Task } from '../types'
import { useStore } from '../store'
import { addDays, formatDay, todayKey } from '../lib/dates'
import { XP } from '../lib/xp'
import { haptic } from '../lib/native'
import { Field, Modal } from './ui'

export function TaskRow({ task, showDate = false }: { task: Task; showDate?: boolean }) {
  const goal = useStore((s) => (task.goalId ? s.goals.find((g) => g.id === task.goalId) : undefined))
  const toggleTask = useStore((s) => s.toggleTask)
  const [editing, setEditing] = useState(false)
  const overdue = !task.done && task.date !== null && task.date < todayKey()

  const toggle = () => {
    haptic(task.done ? 'light' : 'success')
    toggleTask(task.id)
  }

  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl bg-surface-2/60 py-1 pr-3 pl-1">
        <button
          onClick={toggle}
          aria-label={task.done ? 'Mark as not done' : 'Mark as done'}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl active:scale-90"
        >
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition ${
              task.done ? 'border-ok bg-ok text-white' : 'border-subtle/60'
            }`}
          >
            {task.done && <Check size={16} strokeWidth={3} className="animate-pop" />}
          </span>
        </button>
        <button className="min-w-0 flex-1 py-2 text-left" onClick={() => setEditing(true)}>
          <p dir="auto" className={`text-base break-words ${task.done ? 'text-subtle line-through' : 'text-fg'}`}>
            {task.title}
          </p>
          {(goal || (showDate && task.date) || overdue) && (
            <span className="mt-0.5 flex flex-wrap gap-x-2 text-[13px]">
              {overdue && <span className="font-semibold text-bad">Overdue · {formatDay(task.date!)}</span>}
              {!overdue && showDate && task.date && <span className="text-muted">{formatDay(task.date)}</span>}
              {goal && (
                <span className="truncate text-accent">
                  {goal.emoji} {goal.title}
                </span>
              )}
            </span>
          )}
        </button>
        {!task.done && <span className="text-[13px] font-semibold text-xp">+{XP.task}</span>}
      </div>
      {editing && <TaskSheet task={task} onClose={() => setEditing(false)} />}
    </>
  )
}

function DateChips({ date, setDate }: { date: string | null; setDate: (d: string | null) => void }) {
  const today = todayKey()
  const quick: { label: string; value: string | null }[] = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
    { label: 'Next week', value: addDays(today, 7) },
    { label: 'Someday', value: null },
  ]
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {quick.map((q) => (
          <button key={q.label} type="button" onClick={() => setDate(q.value)} className={`chip ${date === q.value ? 'chip-on' : ''}`}>
            {q.label}
          </button>
        ))}
      </div>
      <input type="date" className="input" value={date ?? ''} onChange={(e) => setDate(e.target.value || null)} aria-label="Due date" />
    </div>
  )
}

function GoalSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const goals = useStore((s) => s.goals)
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Link to goal">
      <option value="">No goal</option>
      {goals
        .filter((g) => !g.completedAt || g.id === value)
        .map((g) => (
          <option key={g.id} value={g.id}>
            {g.emoji} {g.title}
          </option>
        ))}
    </select>
  )
}

/** Add a task: title, when, and an optional goal. */
export function TaskForm({ onDone, defaultDate = todayKey() }: { onDone?: () => void; defaultDate?: string | null }) {
  const addTask = useStore((s) => s.addTask)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState<string | null>(defaultDate)
  const [goalId, setGoalId] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addTask(title.trim(), date, goalId || null)
    setTitle('')
    onDone?.()
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <input className="input" placeholder="What do you want to get done?" value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" autoFocus={!!onDone} />
      <Field label="When">
        <DateChips date={date} setDate={setDate} />
      </Field>
      <Field label="Goal (optional)">
        <GoalSelect value={goalId} onChange={setGoalId} />
      </Field>
      <button className="btn-primary w-full" disabled={!title.trim()}>
        <Plus size={18} /> Add task
      </button>
    </form>
  )
}

function TaskSheet({ task, onClose }: { task: Task; onClose: () => void }) {
  const updateTask = useStore((s) => s.updateTask)
  const deleteTask = useStore((s) => s.deleteTask)
  const [title, setTitle] = useState(task.title)
  const [date, setDate] = useState<string | null>(task.date)
  const [goalId, setGoalId] = useState(task.goalId ?? '')

  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    updateTask(task.id, { title: title.trim(), date, goalId: goalId || null })
    onClose()
  }
  const remove = () => {
    if (!task.done || confirm('Delete this task? Its XP will be removed too.')) {
      deleteTask(task.id)
      onClose()
    }
  }

  return (
    <Modal open onClose={onClose} title="Edit task">
      <form onSubmit={save} className="space-y-4">
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" />
        <Field label="When">
          <DateChips date={date} setDate={setDate} />
        </Field>
        <Field label="Goal">
          <GoalSelect value={goalId} onChange={setGoalId} />
        </Field>
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={!title.trim()}>
            Save
          </button>
          <button type="button" className="btn-danger" onClick={remove} aria-label="Delete task">
            <Trash2 size={18} /> Delete
          </button>
        </div>
      </form>
    </Modal>
  )
}

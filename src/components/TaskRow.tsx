import { Check, Trash2 } from 'lucide-react'
import type { Task } from '../types'
import { useStore } from '../store'
import { formatDay, todayKey } from '../lib/dates'

export function TaskRow({ task, showDate = false }: { task: Task; showDate?: boolean }) {
  const goal = useStore((s) => (task.goalId ? s.goals.find((g) => g.id === task.goalId) : undefined))
  const toggleTask = useStore((s) => s.toggleTask)
  const deleteTask = useStore((s) => s.deleteTask)
  const overdue = !task.done && task.date !== null && task.date < todayKey()

  return (
    <div className="group flex items-center gap-3 rounded-2xl bg-white/[0.03] px-3 py-2.5 transition hover:bg-white/[0.06]">
      <button
        onClick={() => toggleTask(task.id)}
        aria-label={task.done ? 'Mark as not done' : 'Mark as done'}
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition active:scale-75 ${
          task.done ? 'border-emerald-400 bg-emerald-400 text-black' : 'border-white/25 hover:border-violet-400'
        }`}
      >
        {task.done && <Check size={16} strokeWidth={3} className="animate-pop" />}
      </button>
      <div className="min-w-0 flex-1">
        <p dir="auto" className={`break-words ${task.done ? 'text-gray-500 line-through' : 'text-gray-100'}`}>
          {task.title}
        </p>
        {(goal || (showDate && task.date) || overdue) && (
          <div className="mt-0.5 flex flex-wrap gap-x-2 text-xs">
            {overdue && <span className="font-semibold text-rose-400">Overdue · {formatDay(task.date!)}</span>}
            {!overdue && showDate && task.date && <span className="text-gray-400">{formatDay(task.date)}</span>}
            {goal && (
              <span className="truncate text-violet-300">
                {goal.emoji} {goal.title}
              </span>
            )}
          </div>
        )}
      </div>
      {!task.done && <span className="text-xs font-semibold text-amber-300/70">+10</span>}
      <button className="icon-btn opacity-60 group-hover:opacity-100" onClick={() => deleteTask(task.id)} aria-label="Delete task">
        <Trash2 size={16} />
      </button>
    </div>
  )
}

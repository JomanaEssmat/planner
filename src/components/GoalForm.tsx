import { useState, type FormEvent } from 'react'
import { Lightbulb } from 'lucide-react'
import type { Category, Goal, Quarter } from '../types'
import { useStore } from '../store'
import { CATEGORIES, GOAL_EMOJIS, GOAL_IDEAS, QUARTERS } from '../lib/goals'
import { Chips, Field, Modal } from './ui'

export function GoalForm({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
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

  if (showIdeas) {
    return (
      <Modal open onClose={onClose} title="New goal">
        <p className="label flex items-center gap-1.5">
          <Lightbulb size={16} /> Start from an idea
        </p>
        <div className="space-y-2">
          {GOAL_IDEAS.map((i) => (
            <button
              key={i.title}
              type="button"
              onClick={() => pickIdea(i)}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface-2 px-4 text-left text-base text-fg transition active:scale-[0.98]"
            >
              <span className="text-2xl">{i.emoji}</span>
              <span className="flex-1">{i.title}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn-ghost mt-4 w-full" onClick={() => setShowIdeas(false)}>
          ✍️ Write my own goal
        </button>
      </Modal>
    )
  }

  return (
    <Modal open onClose={onClose} title={goal ? 'Edit goal' : 'New goal'}>
      <form onSubmit={submit} className="space-y-5">
        <Field label="Goal">
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Land my first dev job" dir="auto" />
        </Field>

        <div>
          <span className="label">Icon</span>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-9">
            {GOAL_EMOJIS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEmoji(e)}
                className={`aspect-square rounded-xl text-2xl transition active:scale-90 ${emoji === e ? 'bg-accent/20 ring-2 ring-accent' : 'bg-surface-2'}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="label">Category</span>
          <Chips value={category} onChange={setCategory} options={CATEGORIES.map((c) => ({ value: c.id, label: `${c.emoji} ${c.label}` }))} />
        </div>

        <div>
          <span className="label">When</span>
          <Chips value={quarter} onChange={setQuarter} options={QUARTERS.map((q) => ({ value: q.id, label: q.id === 'Year' ? 'Whole year' : `${q.label} · ${q.hint}` }))} />
        </div>

        <Field label="Why does it matter?">
          <textarea className="input min-h-20" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Your reason keeps you going on hard days" dir="auto" />
        </Field>

        {!goal && (
          <Field label="Milestones (one per line)">
            <textarea
              className="input min-h-32"
              value={milestones}
              onChange={(e) => setMilestones(e.target.value)}
              placeholder={'Polish my CV\nBuild a portfolio\nApply to 50 companies'}
              dir="auto"
            />
          </Field>
        )}

        <button className="btn-primary w-full" disabled={!title.trim()}>
          {goal ? 'Save changes' : 'Create goal 🎯'}
        </button>
      </form>
    </Modal>
  )
}

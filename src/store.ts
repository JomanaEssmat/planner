import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Achievement, Category, Goal, Quarter, Settings, Task, Vision, XpEvent } from './types'
import { uid } from './lib/id'
import { todayKey } from './lib/dates'
import { XP } from './lib/xp'
import { TEMPLATE_BY_TYPE } from './lib/templates'

export type CelebrationSize = 'small' | 'big' | 'huge'

export interface Award {
  amount: number
  reason: string
  size: CelebrationSize
  nonce: number
}

export interface DataState {
  goals: Goal[]
  tasks: Task[]
  achievements: Achievement[]
  xpEvents: XpEvent[]
  vision: Vision
  settings: Settings
}

export interface NewGoal {
  title: string
  why: string
  emoji: string
  category: Category
  quarter: Quarter
  milestones: string[]
}

interface Actions {
  addTask: (title: string, date: string | null, goalId: string | null) => void
  toggleTask: (id: string) => void
  updateTask: (id: string, patch: Partial<Pick<Task, 'title' | 'date' | 'goalId'>>) => void
  deleteTask: (id: string) => void

  addGoal: (goal: NewGoal) => void
  updateGoal: (id: string, patch: Partial<Pick<Goal, 'title' | 'why' | 'emoji' | 'category' | 'quarter'>>) => void
  deleteGoal: (id: string) => void
  addMilestone: (goalId: string, title: string) => void
  toggleMilestone: (goalId: string, milestoneId: string) => void
  deleteMilestone: (goalId: string, milestoneId: string) => void

  addAchievement: (a: Omit<Achievement, 'id' | 'createdAt'>) => void
  updateAchievement: (id: string, patch: Partial<Omit<Achievement, 'id' | 'createdAt' | 'type'>>) => void
  deleteAchievement: (id: string) => void

  setVision: (patch: Partial<Vision>) => void
  updateSettings: (patch: Partial<Settings>) => void
  importData: (data: DataState) => void
  resetAll: () => void
}

/** Not persisted: the last XP gain, watched by <App> to show toasts, confetti and level-ups. */
interface Transient {
  lastAward: Award | null
}

export type State = DataState & Actions & Transient

const initialData = (): DataState => ({
  goals: [],
  tasks: [],
  achievements: [],
  xpEvents: [],
  vision: { statement: '', word: '' },
  settings: { name: '', showArabicQuotes: true, customQuotes: [] },
})

const now = () => new Date().toISOString()

function xpEvent(amount: number, reason: string, ref: string): XpEvent {
  return { id: uid(), amount, reason, ref, at: now(), day: todayKey() }
}

let nonce = 0
const award = (amount: number, reason: string, size: CelebrationSize): Award => ({ amount, reason, size, nonce: ++nonce })

const withoutRefs = (events: XpEvent[], refs: string[]) => events.filter((e) => !refs.includes(e.ref))

/**
 * A goal is complete when it has milestones and all of them are done.
 * Completing grants a bonus, un-completing takes it back.
 */
function syncGoal(goal: Goal, events: XpEvent[]): { goal: Goal; events: XpEvent[]; bonus: boolean } {
  const complete = goal.milestones.length > 0 && goal.milestones.every((m) => m.done)
  const ref = `goal:${goal.id}`
  if (complete && !goal.completedAt) {
    return {
      goal: { ...goal, completedAt: now() },
      events: [...events, xpEvent(XP.goalComplete, `Goal complete: ${goal.title}`, ref)],
      bonus: true,
    }
  }
  if (!complete && goal.completedAt) {
    return { goal: { ...goal, completedAt: undefined }, events: withoutRefs(events, [ref]), bonus: false }
  }
  return { goal, events, bonus: false }
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initialData(),
      lastAward: null,

      addTask: (title, date, goalId) =>
        set((s) => ({ tasks: [...s.tasks, { id: uid(), title, date, goalId, done: false, createdAt: now() }] })),

      toggleTask: (id) => {
        const task = get().tasks.find((t) => t.id === id)
        if (!task) return
        const ref = `task:${id}`
        if (task.done) {
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: false, doneAt: undefined } : t)),
            xpEvents: withoutRefs(s.xpEvents, [ref]),
          }))
        } else {
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: true, doneAt: now() } : t)),
            xpEvents: [...s.xpEvents, xpEvent(XP.task, task.title, ref)],
            lastAward: award(XP.task, 'Quest done', 'small'),
          }))
        }
      },

      updateTask: (id, patch) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),

      deleteTask: (id) =>
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id), xpEvents: withoutRefs(s.xpEvents, [`task:${id}`]) })),

      addGoal: ({ milestones, ...rest }) =>
        set((s) => ({
          goals: [
            ...s.goals,
            {
              ...rest,
              id: uid(),
              createdAt: now(),
              milestones: milestones.map((title) => ({ id: uid(), title, done: false })),
            },
          ],
        })),

      updateGoal: (id, patch) => set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),

      deleteGoal: (id) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === id)
          const refs = [`goal:${id}`, ...(goal?.milestones.map((m) => `ms:${m.id}`) ?? [])]
          return {
            goals: s.goals.filter((g) => g.id !== id),
            tasks: s.tasks.map((t) => (t.goalId === id ? { ...t, goalId: null } : t)),
            xpEvents: withoutRefs(s.xpEvents, refs),
          }
        }),

      addMilestone: (goalId, title) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId)
          if (!goal) return {}
          const synced = syncGoal({ ...goal, milestones: [...goal.milestones, { id: uid(), title, done: false }] }, s.xpEvents)
          return { goals: s.goals.map((g) => (g.id === goalId ? synced.goal : g)), xpEvents: synced.events }
        }),

      toggleMilestone: (goalId, milestoneId) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId)
          const ms = goal?.milestones.find((m) => m.id === milestoneId)
          if (!goal || !ms) return {}
          const ref = `ms:${milestoneId}`
          const nowDone = !ms.done
          let events = nowDone ? [...s.xpEvents, xpEvent(XP.milestone, ms.title, ref)] : withoutRefs(s.xpEvents, [ref])
          const updated: Goal = {
            ...goal,
            milestones: goal.milestones.map((m) =>
              m.id === milestoneId ? { ...m, done: nowDone, doneAt: nowDone ? now() : undefined } : m,
            ),
          }
          const synced = syncGoal(updated, events)
          events = synced.events
          return {
            goals: s.goals.map((g) => (g.id === goalId ? synced.goal : g)),
            xpEvents: events,
            ...(nowDone && {
              lastAward: synced.bonus
                ? award(XP.milestone + XP.goalComplete, `Goal complete: ${goal.title}`, 'huge')
                : award(XP.milestone, 'Milestone reached', 'big'),
            }),
          }
        }),

      deleteMilestone: (goalId, milestoneId) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId)
          if (!goal) return {}
          const synced = syncGoal(
            { ...goal, milestones: goal.milestones.filter((m) => m.id !== milestoneId) },
            withoutRefs(s.xpEvents, [`ms:${milestoneId}`]),
          )
          return {
            goals: s.goals.map((g) => (g.id === goalId ? synced.goal : g)),
            xpEvents: synced.events,
            ...(synced.bonus && { lastAward: award(XP.goalComplete, `Goal complete: ${goal.title}`, 'huge') }),
          }
        }),

      addAchievement: (a) => {
        const id = uid()
        const tpl = TEMPLATE_BY_TYPE[a.type]
        set((s) => ({
          achievements: [...s.achievements, { ...a, id, createdAt: now() }],
          xpEvents: [...s.xpEvents, xpEvent(tpl.xp, `${tpl.label}: ${a.title}`, `win:${id}`)],
          lastAward: award(tpl.xp, `${tpl.emoji} ${tpl.label} logged`, tpl.xp >= 100 ? 'huge' : 'big'),
        }))
      },

      updateAchievement: (id, patch) =>
        set((s) => ({ achievements: s.achievements.map((a) => (a.id === id ? { ...a, ...patch } : a)) })),

      deleteAchievement: (id) =>
        set((s) => ({
          achievements: s.achievements.filter((a) => a.id !== id),
          xpEvents: withoutRefs(s.xpEvents, [`win:${id}`]),
        })),

      setVision: (patch) => set((s) => ({ vision: { ...s.vision, ...patch } })),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      importData: (data) => set({ ...initialData(), ...data, lastAward: null }),
      resetAll: () => set({ ...initialData(), lastAward: null }),
    }),
    {
      name: 'levelup-2027',
      version: 1,
      partialize: ({ goals, tasks, achievements, xpEvents, vision, settings }): DataState => ({
        goals,
        tasks,
        achievements,
        xpEvents,
        vision,
        settings,
      }),
    },
  ),
)

/** Pull the saveable data out of the store, for backups. */
export function snapshot(): DataState {
  const { goals, tasks, achievements, xpEvents, vision, settings } = useStore.getState()
  return { goals, tasks, achievements, xpEvents, vision, settings }
}

/** Accepts a backup file's parsed JSON; returns null when it does not look like one. */
export function parseBackup(raw: unknown): DataState | null {
  if (!raw || typeof raw !== 'object') return null
  const d = (raw as { data?: unknown }).data ?? raw
  const o = d as Partial<DataState>
  if (!Array.isArray(o.goals) || !Array.isArray(o.tasks) || !Array.isArray(o.achievements) || !Array.isArray(o.xpEvents)) {
    return null
  }
  const base = initialData()
  return {
    goals: o.goals,
    tasks: o.tasks,
    achievements: o.achievements,
    xpEvents: o.xpEvents,
    vision: { ...base.vision, ...o.vision },
    settings: { ...base.settings, ...o.settings },
  }
}

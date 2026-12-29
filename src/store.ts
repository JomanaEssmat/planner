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
  /** Tombstones: id → when it was deleted, so a delete on one device also wins on the other. */
  deleted: Record<string, string>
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

  addAchievement: (a: Omit<Achievement, 'id' | 'createdAt' | 'updatedAt'>) => void
  updateAchievement: (id: string, patch: Partial<Omit<Achievement, 'id' | 'createdAt' | 'updatedAt' | 'type'>>) => void
  deleteAchievement: (id: string) => void

  setVision: (patch: Partial<Omit<Vision, 'updatedAt'>>) => void
  updateSettings: (patch: Partial<Omit<Settings, 'updatedAt'>>) => void
  /** Replace all data (backup restore, or the result of a sync merge). */
  replaceData: (data: DataState) => void
  resetAll: () => void
}

/** Not persisted: the last XP gain, watched by <Celebrations> for toasts, confetti and level-ups. */
interface Transient {
  lastAward: Award | null
}

export type State = DataState & Actions & Transient

export const initialData = (): DataState => ({
  goals: [],
  tasks: [],
  achievements: [],
  xpEvents: [],
  vision: { statement: '', word: '' },
  settings: { name: '', showArabicQuotes: true, customQuotes: [] },
  deleted: {},
})

const now = () => new Date().toISOString()

function xpEvent(amount: number, reason: string, ref: string): XpEvent {
  return { id: uid(), amount, reason, ref, at: now(), day: todayKey() }
}

let nonce = 0
const award = (amount: number, reason: string, size: CelebrationSize): Award => ({ amount, reason, size, nonce: ++nonce })

type Ledger = Pick<DataState, 'xpEvents' | 'deleted'>

/** Remove the XP events earned by these refs, leaving tombstones behind. */
function dropRefs(l: Ledger, refs: string[]): Ledger {
  const gone = l.xpEvents.filter((e) => refs.includes(e.ref))
  if (gone.length === 0) return l
  const at = now()
  const deleted = { ...l.deleted }
  for (const e of gone) deleted[e.id] = at
  return { xpEvents: l.xpEvents.filter((e) => !refs.includes(e.ref)), deleted }
}

function tombstone(deleted: Record<string, string>, ...ids: string[]) {
  const at = now()
  return { ...deleted, ...Object.fromEntries(ids.map((id) => [id, at])) }
}

/**
 * A goal is complete when it has milestones and all of them are done.
 * Completing grants a bonus, un-completing takes it back.
 */
function syncGoal(goal: Goal, l: Ledger): { goal: Goal; ledger: Ledger; bonus: boolean } {
  const complete = goal.milestones.length > 0 && goal.milestones.every((m) => m.done)
  const ref = `goal:${goal.id}`
  if (complete && !goal.completedAt) {
    return {
      goal: { ...goal, completedAt: now() },
      ledger: { ...l, xpEvents: [...l.xpEvents, xpEvent(XP.goalComplete, `Goal complete: ${goal.title}`, ref)] },
      bonus: true,
    }
  }
  if (!complete && goal.completedAt) {
    return { goal: { ...goal, completedAt: undefined }, ledger: dropRefs(l, [ref]), bonus: false }
  }
  return { goal, ledger: l, bonus: false }
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initialData(),
      lastAward: null,

      addTask: (title, date, goalId) =>
        set((s) => ({ tasks: [...s.tasks, { id: uid(), title, date, goalId, done: false, createdAt: now(), updatedAt: now() }] })),

      toggleTask: (id) => {
        const task = get().tasks.find((t) => t.id === id)
        if (!task) return
        const ref = `task:${id}`
        if (task.done) {
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: false, doneAt: undefined, doneSetAt: now(), updatedAt: now() } : t)),
            ...dropRefs(s, [ref]),
          }))
        } else {
          set((s) => ({
            tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: true, doneAt: now(), doneSetAt: now(), updatedAt: now() } : t)),
            xpEvents: [...s.xpEvents, xpEvent(XP.task, task.title, ref)],
            lastAward: award(XP.task, 'Quest done', 'small'),
          }))
        }
      },

      updateTask: (id, patch) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: now() } : t)) })),

      deleteTask: (id) =>
        set((s) => {
          const l = dropRefs(s, [`task:${id}`])
          return { tasks: s.tasks.filter((t) => t.id !== id), xpEvents: l.xpEvents, deleted: tombstone(l.deleted, id) }
        }),

      addGoal: ({ milestones, ...rest }) =>
        set((s) => ({
          goals: [
            ...s.goals,
            {
              ...rest,
              id: uid(),
              createdAt: now(),
              updatedAt: now(),
              milestones: milestones.map((title) => ({ id: uid(), title, done: false })),
            },
          ],
        })),

      updateGoal: (id, patch) =>
        set((s) => ({ goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch, updatedAt: now() } : g)) })),

      deleteGoal: (id) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === id)
          const l = dropRefs(s, [`goal:${id}`, ...(goal?.milestones.map((m) => `ms:${m.id}`) ?? [])])
          return {
            goals: s.goals.filter((g) => g.id !== id),
            tasks: s.tasks.map((t) => (t.goalId === id ? { ...t, goalId: null, updatedAt: now() } : t)),
            xpEvents: l.xpEvents,
            deleted: tombstone(l.deleted, id),
          }
        }),

      addMilestone: (goalId, title) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId)
          if (!goal) return {}
          const r = syncGoal({ ...goal, updatedAt: now(), milestones: [...goal.milestones, { id: uid(), title, done: false }] }, s)
          return { goals: s.goals.map((g) => (g.id === goalId ? r.goal : g)), xpEvents: r.ledger.xpEvents, deleted: r.ledger.deleted }
        }),

      toggleMilestone: (goalId, milestoneId) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId)
          const ms = goal?.milestones.find((m) => m.id === milestoneId)
          if (!goal || !ms) return {}
          const ref = `ms:${milestoneId}`
          const nowDone = !ms.done
          const ledger: Ledger = nowDone ? { ...s, xpEvents: [...s.xpEvents, xpEvent(XP.milestone, ms.title, ref)] } : dropRefs(s, [ref])
          const updated: Goal = {
            ...goal,
            updatedAt: now(),
            milestones: goal.milestones.map((m) => (m.id === milestoneId ? { ...m, done: nowDone, doneAt: nowDone ? now() : undefined, doneSetAt: now() } : m)),
          }
          const r = syncGoal(updated, ledger)
          return {
            goals: s.goals.map((g) => (g.id === goalId ? r.goal : g)),
            xpEvents: r.ledger.xpEvents,
            deleted: r.ledger.deleted,
            ...(nowDone && {
              lastAward: r.bonus
                ? award(XP.milestone + XP.goalComplete, `Goal complete: ${goal.title}`, 'huge')
                : award(XP.milestone, 'Milestone reached', 'big'),
            }),
          }
        }),

      deleteMilestone: (goalId, milestoneId) =>
        set((s) => {
          const goal = s.goals.find((g) => g.id === goalId)
          if (!goal) return {}
          const r = syncGoal(
            { ...goal, updatedAt: now(), milestones: goal.milestones.filter((m) => m.id !== milestoneId) },
            dropRefs(s, [`ms:${milestoneId}`]),
          )
          return {
            goals: s.goals.map((g) => (g.id === goalId ? r.goal : g)),
            xpEvents: r.ledger.xpEvents,
            deleted: tombstone(r.ledger.deleted, milestoneId),
            ...(r.bonus && { lastAward: award(XP.goalComplete, `Goal complete: ${goal.title}`, 'huge') }),
          }
        }),

      addAchievement: (a) => {
        const id = uid()
        const tpl = TEMPLATE_BY_TYPE[a.type]
        set((s) => ({
          achievements: [...s.achievements, { ...a, id, createdAt: now(), updatedAt: now() }],
          xpEvents: [...s.xpEvents, xpEvent(tpl.xp, `${tpl.label}: ${a.title}`, `win:${id}`)],
          lastAward: award(tpl.xp, `${tpl.emoji} ${tpl.label} logged`, tpl.xp >= 100 ? 'huge' : 'big'),
        }))
      },

      updateAchievement: (id, patch) =>
        set((s) => ({ achievements: s.achievements.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now() } : a)) })),

      deleteAchievement: (id) =>
        set((s) => {
          const l = dropRefs(s, [`win:${id}`])
          return { achievements: s.achievements.filter((a) => a.id !== id), xpEvents: l.xpEvents, deleted: tombstone(l.deleted, id) }
        }),

      setVision: (patch) => set((s) => ({ vision: { ...s.vision, ...patch, updatedAt: now() } })),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch, updatedAt: now() } })),

      replaceData: (data) => set({ ...initialData(), ...data }),
      resetAll: () => set({ ...initialData(), lastAward: null }),
    }),
    {
      name: 'levelup-2027',
      version: 2,
      partialize: (s): DataState => pickData(s),
      // v1 → v2: add updatedAt to every item and an empty tombstone list (needed for sync).
      migrate: (persisted, version) => {
        const d = persisted as DataState
        if (version < 2) {
          for (const list of [d.goals, d.tasks, d.achievements] as { createdAt: string; updatedAt?: string }[][]) {
            for (const item of list ?? []) item.updatedAt ??= item.createdAt
          }
          d.deleted ??= {}
        }
        return d
      },
    },
  ),
)

function pickData(s: DataState): DataState {
  const { goals, tasks, achievements, xpEvents, vision, settings, deleted } = s
  return { goals, tasks, achievements, xpEvents, vision, settings, deleted }
}

/** The saveable data, for backups and sync. */
export function snapshot(): DataState {
  return pickData(useStore.getState())
}

/** Accepts a backup / sync file's parsed JSON; returns null when it does not look like one. */
export function parseBackup(raw: unknown): DataState | null {
  if (!raw || typeof raw !== 'object') return null
  const d = (raw as { data?: unknown }).data ?? raw
  const o = d as Partial<DataState>
  if (!Array.isArray(o.goals) || !Array.isArray(o.tasks) || !Array.isArray(o.achievements) || !Array.isArray(o.xpEvents)) {
    return null
  }
  const base = initialData()
  const withUpdated = <T extends { createdAt: string; updatedAt?: string }>(list: T[]) =>
    list.map((i) => ({ ...i, updatedAt: i.updatedAt ?? i.createdAt }))
  return {
    goals: withUpdated(o.goals),
    tasks: withUpdated(o.tasks),
    achievements: withUpdated(o.achievements),
    xpEvents: o.xpEvents,
    vision: { ...base.vision, ...o.vision },
    settings: { ...base.settings, ...o.settings },
    deleted: o.deleted ?? {},
  }
}

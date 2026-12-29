import type { DataState } from '../store'
import type { Goal, Milestone, Task, XpEvent } from '../types'
import { toKey } from './dates'
import { XP } from './xp'

const TOMBSTONE_DAYS = 180

type Tombstones = Record<string, string>
type Versioned = { id: string; createdAt: string; updatedAt?: string }
type Tickable = { done: boolean; doneAt?: string; doneSetAt?: string }

const newer = <T extends { updatedAt?: string }>(a: T, b: T) => ((b.updatedAt ?? '') > (a.updatedAt ?? '') ? b : a)

/** Merge two lists by id. Items on both sides go through `combine`; deleted ones are dropped. */
function mergeById<T extends Versioned>(a: T[], b: T[], deleted: Tombstones, combine: (x: T, y: T) => T = newer): T[] {
  const map = new Map(a.map((i) => [i.id, i]))
  for (const item of b) {
    const cur = map.get(item.id)
    map.set(item.id, cur ? combine(cur, item) : item)
  }
  return [...map.values()].filter((i) => !deleted[i.id]).sort((x, y) => x.createdAt.localeCompare(y.createdAt))
}

/**
 * Whichever side was ticked or unticked last. Kept apart from `updatedAt`, so renaming something
 * on one device doesn't undo a tick made on the other.
 */
function lastTick(a: Tickable, b: Tickable): Tickable {
  // Older data has no doneSetAt, but a ticked item still has doneAt.
  const stamp = (t: Tickable) => t.doneSetAt ?? t.doneAt ?? ''
  const pick = stamp(a) === stamp(b) ? (b.done ? b : a) : stamp(b) > stamp(a) ? b : a
  return { done: pick.done, doneAt: pick.doneAt, doneSetAt: pick.doneSetAt }
}

const mergeTask = (a: Task, b: Task): Task => ({ ...newer(a, b), ...lastTick(a, b) })

/** Goal details come from the newest edit; its milestones are merged one by one. */
function mergeGoal(a: Goal, b: Goal, deleted: Tombstones): Goal {
  const top = newer(a, b)
  const other = top === a ? b : a
  const theirs = new Map(other.milestones.map((m) => [m.id, m]))
  const mine = new Set(top.milestones.map((m) => m.id))
  const milestones: Milestone[] = [
    ...top.milestones.map((m) => {
      const o = theirs.get(m.id)
      return o ? { ...m, ...lastTick(m, o) } : m
    }),
    ...other.milestones.filter((m) => !mine.has(m.id)),
  ]
  return { ...top, completedAt: top.completedAt ?? other.completedAt, milestones: milestones.filter((m) => !deleted[m.id]) }
}

/** Merged milestones can finish a goal, or re-open one, that neither device saw that way. */
function settleCompletion(goal: Goal): Goal {
  if (goal.milestones.length === 0 || goal.milestones.some((m) => !m.done)) return { ...goal, completedAt: undefined }
  if (goal.completedAt) return goal
  const last = goal.milestones.map((m) => m.doneAt ?? '').sort().at(-1)
  return { ...goal, completedAt: last || goal.updatedAt }
}

function mergeEvents(a: XpEvent[], b: XpEvent[], data: Pick<DataState, 'goals' | 'tasks' | 'achievements' | 'deleted'>): XpEvent[] {
  const earned = new Set([
    ...data.tasks.filter((t) => t.done).map((t) => `task:${t.id}`),
    ...data.goals.flatMap((g) => g.milestones.filter((m) => m.done).map((m) => `ms:${m.id}`)),
    ...data.goals.filter((g) => g.completedAt).map((g) => `goal:${g.id}`),
    ...data.achievements.map((w) => `win:${w.id}`),
  ])
  // Each ref ("task:<id>", "win:<id>"…) can earn XP once, so keep the earliest event per ref.
  const byRef = new Map<string, XpEvent>()
  for (const e of [...a, ...b]) {
    if (data.deleted[e.id]) continue
    // XP for something that ended up undone or deleted goes away with it.
    if (/^(task|ms|goal|win):/.test(e.ref) && !earned.has(e.ref)) continue
    const cur = byRef.get(e.ref)
    if (!cur || e.at < cur.at || (e.at === cur.at && e.id < cur.id)) byRef.set(e.ref, e)
  }
  for (const g of data.goals) {
    const ref = `goal:${g.id}`
    if (!g.completedAt || byRef.has(ref)) continue
    // Completed by the merge itself. The id is predictable so that both devices create the same event.
    byRef.set(ref, {
      id: `${ref}@${g.completedAt}`,
      amount: XP.goalComplete,
      reason: `Goal complete: ${g.title}`,
      ref,
      at: g.completedAt,
      day: toKey(new Date(g.completedAt)),
    })
  }
  return [...byRef.values()].sort((x, y) => x.at.localeCompare(y.at) || x.id.localeCompare(y.id))
}

function mergeTombstones(a: Tombstones, b: Tombstones): Tombstones {
  const cutoff = new Date(Date.now() - TOMBSTONE_DAYS * 86_400_000).toISOString()
  const out: Tombstones = {}
  for (const [id, at] of [...Object.entries(a), ...Object.entries(b)]) {
    if (at < cutoff) continue
    if (!out[id] || at > out[id]) out[id] = at
  }
  return out
}

/**
 * Combine two copies of the data (this device + the synced copy).
 * Newest edit wins per item, ticks are merged separately, deletes always win, XP is never counted twice.
 */
export function mergeData(a: DataState, b: DataState): DataState {
  const deleted = mergeTombstones(a.deleted ?? {}, b.deleted ?? {})
  const goals = mergeById(a.goals, b.goals, deleted, (x, y) => mergeGoal(x, y, deleted)).map(settleCompletion)
  const tasks = mergeById(a.tasks, b.tasks, deleted, mergeTask)
  const achievements = mergeById(a.achievements, b.achievements, deleted)
  return {
    goals,
    tasks,
    achievements,
    xpEvents: mergeEvents(a.xpEvents, b.xpEvents, { goals, tasks, achievements, deleted }),
    vision: newer(a.vision, b.vision),
    settings: newer(a.settings, b.settings),
    deleted,
  }
}

/** Fingerprint that ignores item order and key order, to tell whether two copies hold the same data. */
export function fingerprint(d: DataState): string {
  const byId = <T extends { id: string }>(l: T[]) => [...l].sort((x, y) => x.id.localeCompare(y.id))
  const sortKeys = (_: string, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => (x < y ? -1 : 1))) : v
  return JSON.stringify([byId(d.goals), byId(d.tasks), byId(d.achievements), byId(d.xpEvents), d.vision, d.settings, d.deleted ?? {}], sortKeys)
}

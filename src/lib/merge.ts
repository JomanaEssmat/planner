import type { DataState } from '../store'
import type { XpEvent } from '../types'

const TOMBSTONE_DAYS = 180

type Versioned = { id: string; createdAt: string; updatedAt?: string }

function newestById<T extends Versioned>(a: T[], b: T[], deleted: Record<string, string>): T[] {
  const map = new Map(a.map((i) => [i.id, i]))
  for (const item of b) {
    const cur = map.get(item.id)
    if (!cur || (item.updatedAt ?? '') > (cur.updatedAt ?? '')) map.set(item.id, item)
  }
  return [...map.values()].filter((i) => !deleted[i.id]).sort((x, y) => x.createdAt.localeCompare(y.createdAt))
}

function mergeEvents(a: XpEvent[], b: XpEvent[], deleted: Record<string, string>): XpEvent[] {
  // Each ref ("task:<id>", "win:<id>"…) can earn XP once, so keep the earliest event per ref.
  const byRef = new Map<string, XpEvent>()
  for (const e of [...a, ...b]) {
    if (deleted[e.id]) continue
    const cur = byRef.get(e.ref)
    if (!cur || e.at < cur.at || (e.at === cur.at && e.id < cur.id)) byRef.set(e.ref, e)
  }
  return [...byRef.values()].sort((x, y) => x.at.localeCompare(y.at) || x.id.localeCompare(y.id))
}

function mergeTombstones(a: Record<string, string>, b: Record<string, string>): Record<string, string> {
  const cutoff = new Date(Date.now() - TOMBSTONE_DAYS * 86_400_000).toISOString()
  const out: Record<string, string> = {}
  for (const [id, at] of [...Object.entries(a), ...Object.entries(b)]) {
    if (at < cutoff) continue
    if (!out[id] || at > out[id]) out[id] = at
  }
  return out
}

const newer = <T extends { updatedAt?: string }>(a: T, b: T) => ((b.updatedAt ?? '') > (a.updatedAt ?? '') ? b : a)

/**
 * Combine two copies of the data (this device + the synced copy).
 * Newest edit wins per item, deletes always win, XP is never counted twice.
 */
export function mergeData(a: DataState, b: DataState): DataState {
  const deleted = mergeTombstones(a.deleted ?? {}, b.deleted ?? {})
  return {
    goals: newestById(a.goals, b.goals, deleted),
    tasks: newestById(a.tasks, b.tasks, deleted),
    achievements: newestById(a.achievements, b.achievements, deleted),
    xpEvents: mergeEvents(a.xpEvents, b.xpEvents, deleted),
    vision: newer(a.vision, b.vision),
    settings: newer(a.settings, b.settings),
    deleted,
  }
}

/** Order-independent fingerprint, to tell whether two copies hold the same data. */
export function fingerprint(d: DataState): string {
  const byId = <T extends { id: string }>(l: T[]) => [...l].sort((x, y) => x.id.localeCompare(y.id))
  const keys = Object.keys(d.deleted ?? {}).sort()
  return JSON.stringify([
    byId(d.goals),
    byId(d.tasks),
    byId(d.achievements),
    byId(d.xpEvents),
    d.vision,
    d.settings,
    keys.map((k) => [k, d.deleted[k]]),
  ])
}

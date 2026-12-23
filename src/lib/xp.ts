import type { XpEvent } from '../types'
import { addDays, todayKey } from './dates'

export const XP = {
  task: 10,
  milestone: 25,
  goalComplete: 100,
} as const

const TITLES: { title: string; emoji: string }[] = [
  { title: 'Intern', emoji: '🐣' },
  { title: 'Junior Dev', emoji: '🌱' },
  { title: 'Developer', emoji: '💻' },
  { title: 'Mid-Level Engineer', emoji: '⚙️' },
  { title: 'Senior Engineer', emoji: '🔥' },
  { title: 'Tech Lead', emoji: '🧭' },
  { title: 'Staff Engineer', emoji: '🛰️' },
  { title: 'Principal Engineer', emoji: '🧠' },
  { title: 'Distinguished Engineer', emoji: '💎' },
  { title: 'Legend', emoji: '👑' },
]

/** Total XP needed to reach a level: 0, 100, 300, 600, 1000, 1500, ... */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1)
}

export interface LevelInfo {
  level: number
  title: string
  emoji: string
  /** XP earned inside the current level. */
  into: number
  /** XP between this level and the next. */
  span: number
  progress: number
}

export function levelInfo(totalXp: number): LevelInfo {
  let level = 1
  while (totalXp >= xpForLevel(level + 1)) level++
  const base = xpForLevel(level)
  const span = xpForLevel(level + 1) - base
  const t = TITLES[Math.min(level, TITLES.length) - 1]
  return { level, title: t.title, emoji: t.emoji, into: totalXp - base, span, progress: (totalXp - base) / span }
}

export function totalXp(events: XpEvent[]): number {
  return events.reduce((sum, e) => sum + e.amount, 0)
}

export function xpByDay(events: XpEvent[]): Map<string, number> {
  const map = new Map<string, number>()
  for (const e of events) map.set(e.day, (map.get(e.day) ?? 0) + e.amount)
  return map
}

/** Consecutive active days ending today, or ending yesterday if nothing is done yet today. */
export function currentStreak(events: XpEvent[], today = todayKey()): number {
  const byDay = xpByDay(events)
  const active = (k: string) => (byDay.get(k) ?? 0) > 0
  let day = active(today) ? today : addDays(today, -1)
  let streak = 0
  while (active(day)) {
    streak++
    day = addDays(day, -1)
  }
  return streak
}

export function bestStreak(events: XpEvent[]): number {
  const days = [...xpByDay(events).entries()].filter(([, xp]) => xp > 0).map(([d]) => d).sort()
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

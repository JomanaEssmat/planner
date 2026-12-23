import type { Quarter } from '../types'

export const TARGET_YEAR = 2027

const pad = (n: number) => String(n).padStart(2, '0')

/** Local-time day key, YYYY-MM-DD. */
export function toKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayKey(): string {
  return toKey(new Date())
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, n: number): string {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export function daysBetween(fromK: string, toK: string): number {
  return Math.round((fromKey(toK).getTime() - fromKey(fromK).getTime()) / 86_400_000)
}

export function formatDay(key: string): string {
  const diff = daysBetween(todayKey(), key)
  if (diff === 0) return 'Today'
  if (diff === 1) return 'Tomorrow'
  if (diff === -1) return 'Yesterday'
  return fromKey(key).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

export function formatLong(d = new Date()): string {
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
}

export function currentQuarter(d = new Date()): Quarter {
  return (['Q1', 'Q2', 'Q3', 'Q4'] as const)[Math.floor(d.getMonth() / 3)]
}

export function greeting(d = new Date()): string {
  const h = d.getHours()
  if (h < 5) return 'Still up'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export type YearStatus =
  | { mode: 'countdown'; daysLeft: number; progressOfPrev: number }
  | { mode: 'running'; dayOfYear: number; totalDays: number; percent: number }
  | { mode: 'done' }

/** Where we are relative to the target year: counting down to it, inside it, or past it. */
export function yearStatus(now = new Date()): YearStatus {
  const start = new Date(TARGET_YEAR, 0, 1)
  const end = new Date(TARGET_YEAR + 1, 0, 1)
  if (now < start) {
    const prevStart = new Date(TARGET_YEAR - 1, 0, 1)
    return {
      mode: 'countdown',
      daysLeft: daysBetween(toKey(now), toKey(start)),
      progressOfPrev: (now.getTime() - prevStart.getTime()) / (start.getTime() - prevStart.getTime()),
    }
  }
  if (now >= end) return { mode: 'done' }
  const totalDays = daysBetween(toKey(start), toKey(end))
  const dayOfYear = daysBetween(toKey(start), toKey(now)) + 1
  return { mode: 'running', dayOfYear, totalDays, percent: (now.getTime() - start.getTime()) / (end.getTime() - start.getTime()) }
}

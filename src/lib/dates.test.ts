import { describe, expect, it } from 'vitest'
import { initialData } from '../store'
import type { XpEvent } from '../types'
import { addDays, daysBetween, todayKey, yearStatus } from './dates'
import { buildSchedule } from './schedule'
import { bestStreak, currentStreak, levelInfo } from './xp'

const on = (day: string): XpEvent => ({ id: day, amount: 10, reason: '', ref: day, at: day, day })

describe('dates', () => {
  it('crosses the new year', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(daysBetween('2026-12-29', '2027-01-01')).toBe(3)
  })
  it('counts down, runs, then finishes', () => {
    expect(yearStatus(new Date(2026, 11, 31, 23))).toMatchObject({ mode: 'countdown', daysLeft: 1 })
    expect(yearStatus(new Date(2027, 0, 1))).toMatchObject({ mode: 'running', dayOfYear: 1, totalDays: 365 })
    expect(yearStatus(new Date(2028, 0, 1)).mode).toBe('done')
  })
})

describe('streaks and levels', () => {
  it('keeps the streak alive until today is over', () => {
    const events = ['2027-01-03', '2027-01-04', '2027-01-05'].map(on)
    expect(currentStreak(events, '2027-01-05')).toBe(3)
    expect(currentStreak(events, '2027-01-06')).toBe(3)
    expect(currentStreak(events, '2027-01-07')).toBe(0)
  })
  it('finds the best run', () => {
    expect(bestStreak(['2026-12-31', '2027-01-01', '2027-01-04'].map(on))).toBe(2)
  })
  it('levels up at 100 and 300 XP', () => {
    expect([99, 100, 299, 300].map((x) => levelInfo(x).level)).toEqual([1, 2, 2, 3])
  })
})

describe('notifications', () => {
  it('are all in the future, in order, and within the iPhone limit', () => {
    const now = new Date()
    const plan = buildSchedule(initialData(), { enabled: true, morning: '08:30', evening: '21:00', weeklyDay: 5, weekly: '18:00', language: 'mix' }, now)
    expect(plan.length).toBeGreaterThan(0)
    expect(plan.length).toBeLessThanOrEqual(60)
    expect(plan.every((n) => n.at > now)).toBe(true)
    expect(plan.map((n) => n.at.getTime())).toEqual(plan.map((n) => n.at.getTime()).sort((a, b) => a - b))
  })
  it('skip the evening nudge once something is done today', () => {
    const prefs = { enabled: true, morning: '00:00', evening: '23:59', weeklyDay: 5, weekly: '18:00', language: 'en' as const }
    const tonight = (events: XpEvent[]) =>
      buildSchedule({ ...initialData(), xpEvents: events }, prefs, new Date(0), 1).filter((n) => n.kind === 'evening').length
    expect(tonight([])).toBe(1)
    expect(tonight([on(todayKey())])).toBe(0)
  })
})

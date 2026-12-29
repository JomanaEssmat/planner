import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { initialData, snapshot, useStore, type DataState } from '../store'
import { fingerprint, mergeData } from './merge'
import { totalXp } from './xp'

/** Run some edits on one device's copy of the data, at a given minute, and return the new copy. */
function edit(data: DataState, minute: number, change: (s: ReturnType<typeof useStore.getState>) => void): DataState {
  vi.setSystemTime(new Date(2027, 0, 5, 12, minute))
  useStore.getState().replaceData(structuredClone(data))
  change(useStore.getState())
  return structuredClone(snapshot())
}

const start = () =>
  edit(initialData(), 0, (s) => {
    s.addGoal({ title: 'Goal', why: '', emoji: '🎯', category: 'career', quarter: 'Q1', milestones: ['one', 'two'] })
    s.addTask('Task', '2027-01-05', null)
  })

/** Both devices must end up with the same data, whichever one syncs first. */
function mergeBothWays(a: DataState, b: DataState): DataState {
  const ab = mergeData(a, b)
  expect(fingerprint(mergeData(b, a))).toBe(fingerprint(ab))
  expect(fingerprint(mergeData(ab, b))).toBe(fingerprint(ab))
  expect(fingerprint(mergeData(a, ab))).toBe(fingerprint(ab))
  return ab
}
const done = (d: DataState) => d.goals[0].milestones.map((m) => m.done)

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }))
afterEach(() => vi.useRealTimers())

describe('milestones edited on two devices', () => {
  it('keeps both ticks, completes the goal and gives the bonus once', () => {
    const base = start()
    const [one, two] = base.goals[0].milestones
    const phone = edit(base, 1, (s) => s.toggleMilestone(base.goals[0].id, one.id))
    const laptop = edit(base, 2, (s) => s.toggleMilestone(base.goals[0].id, two.id))
    const m = mergeBothWays(phone, laptop)
    expect(done(m)).toEqual([true, true])
    expect(m.goals[0].completedAt).toBeTruthy()
    expect(totalXp(m.xpEvents)).toBe(150)
  })

  it('keeps a tick when the goal was renamed later on the other device', () => {
    const base = start()
    const g = base.goals[0]
    const phone = edit(base, 1, (s) => s.toggleMilestone(g.id, g.milestones[0].id))
    const laptop = edit(base, 2, (s) => s.updateGoal(g.id, { title: 'Renamed' }))
    const m = mergeBothWays(phone, laptop)
    expect(m.goals[0].title).toBe('Renamed')
    expect(done(m)).toEqual([true, false])
  })

  it('lets a later untick win, and takes its XP back', () => {
    const base = start()
    const g = base.goals[0]
    const phone = edit(base, 1, (s) => s.toggleMilestone(g.id, g.milestones[0].id))
    const laptop = edit(edit(base, 2, (s) => s.toggleMilestone(g.id, g.milestones[0].id)), 3, (s) => s.toggleMilestone(g.id, g.milestones[0].id))
    const m = mergeBothWays(phone, laptop)
    expect(done(m)).toEqual([false, false])
    expect(totalXp(m.xpEvents)).toBe(0)
  })

  it('keeps milestones added on both devices', () => {
    const base = start()
    const g = base.goals[0]
    const phone = edit(base, 1, (s) => s.addMilestone(g.id, 'phone'))
    const laptop = edit(base, 2, (s) => s.addMilestone(g.id, 'laptop'))
    const m = mergeBothWays(phone, laptop)
    expect(m.goals[0].milestones.map((x) => x.title).sort()).toEqual(['laptop', 'one', 'phone', 'two'])
  })

  it('does not bring back a deleted milestone', () => {
    const base = start()
    const g = base.goals[0]
    const phone = edit(base, 1, (s) => s.deleteMilestone(g.id, g.milestones[0].id))
    const laptop = edit(base, 2, (s) => s.toggleMilestone(g.id, g.milestones[0].id))
    const m = mergeBothWays(phone, laptop)
    expect(m.goals[0].milestones.map((x) => x.title)).toEqual(['two'])
    expect(totalXp(m.xpEvents)).toBe(0)
  })

  it('takes the bonus back when the other device added a milestone', () => {
    const base = start()
    const g = base.goals[0]
    const phone = edit(base, 1, (s) => g.milestones.forEach((x) => s.toggleMilestone(g.id, x.id)))
    const laptop = edit(base, 2, (s) => s.addMilestone(g.id, 'three'))
    const m = mergeBothWays(phone, laptop)
    expect(m.goals[0].completedAt).toBeUndefined()
    expect(totalXp(m.xpEvents)).toBe(50)
  })

  it('understands data saved before milestones had timestamps', () => {
    const base = start()
    const g = base.goals[0]
    const old = (d: DataState) => {
      for (const m of d.goals[0].milestones) delete m.doneSetAt
      return d
    }
    const phone = old(edit(base, 1, (s) => s.toggleMilestone(g.id, g.milestones[0].id)))
    const laptop = old(edit(base, 2, (s) => s.toggleMilestone(g.id, g.milestones[1].id)))
    expect(done(mergeBothWays(phone, laptop))).toEqual([true, true])
  })
})

describe('tasks edited on two devices', () => {
  it('keeps a tick when the task was renamed later on the other device', () => {
    const base = start()
    const id = base.tasks[0].id
    const phone = edit(base, 1, (s) => s.toggleTask(id))
    const laptop = edit(base, 2, (s) => s.updateTask(id, { title: 'Renamed' }))
    const m = mergeBothWays(phone, laptop)
    expect(m.tasks[0]).toMatchObject({ title: 'Renamed', done: true })
    expect(totalXp(m.xpEvents)).toBe(10)
  })

  it('counts XP once when both devices tick the same task', () => {
    const base = start()
    const id = base.tasks[0].id
    const m = mergeBothWays(
      edit(base, 1, (s) => s.toggleTask(id)),
      edit(base, 2, (s) => s.toggleTask(id)),
    )
    expect(totalXp(m.xpEvents)).toBe(10)
  })

  it('lets a delete win over an edit', () => {
    const base = start()
    const id = base.tasks[0].id
    const m = mergeBothWays(
      edit(base, 1, (s) => s.deleteTask(id)),
      edit(base, 2, (s) => s.toggleTask(id)),
    )
    expect(m.tasks).toHaveLength(0)
    expect(totalXp(m.xpEvents)).toBe(0)
  })
})

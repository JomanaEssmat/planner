import { beforeEach, describe, expect, it } from 'vitest'
import { parseBackup, snapshot, useStore } from './store'
import { backupJson } from './lib/export'
import { totalXp } from './lib/xp'

const s = () => useStore.getState()
const xp = () => totalXp(s().xpEvents)
const newGoal = (milestones: string[]) => {
  s().addGoal({ title: 'Goal', why: '', emoji: '🎯', category: 'career', quarter: 'Q1', milestones })
  return s().goals.at(-1)!
}

beforeEach(() => s().resetAll())

describe('tasks', () => {
  it('gives XP when done and takes it back when undone', () => {
    s().addTask('Read', '2027-01-01', null)
    const id = s().tasks[0].id
    s().toggleTask(id)
    expect(xp()).toBe(10)
    s().toggleTask(id)
    expect(xp()).toBe(0)
    expect(s().tasks[0].done).toBe(false)
  })

  it('leaves a tombstone when deleted', () => {
    s().addTask('Read', null, null)
    const id = s().tasks[0].id
    s().deleteTask(id)
    expect(s().tasks).toHaveLength(0)
    expect(s().deleted[id]).toBeTruthy()
  })
})

describe('goals', () => {
  it('adds a milestone to an existing goal', () => {
    const g = newGoal(['one'])
    s().addMilestone(g.id, 'two')
    expect(s().goals[0].milestones.map((m) => m.title)).toEqual(['one', 'two'])
  })

  it('gives the bonus when every milestone is done, and takes it back when a new one is added', () => {
    const g = newGoal(['one'])
    s().toggleMilestone(g.id, g.milestones[0].id)
    expect(xp()).toBe(125)
    expect(s().goals[0].completedAt).toBeTruthy()
    s().addMilestone(g.id, 'two')
    expect(xp()).toBe(25)
    expect(s().goals[0].completedAt).toBeUndefined()
  })

  it('unlinks tasks and removes XP when a goal is deleted', () => {
    const g = newGoal(['one', 'two'])
    s().addTask('Step', null, g.id)
    s().toggleMilestone(g.id, g.milestones[0].id)
    s().deleteGoal(g.id)
    expect(xp()).toBe(0)
    expect(s().tasks[0].goalId).toBeNull()
  })
})

describe('backup', () => {
  it('survives an export and import', () => {
    const g = newGoal(['one'])
    s().toggleMilestone(g.id, g.milestones[0].id)
    s().addTask('تعلّم', '2027-01-01', g.id)
    const before = snapshot()
    expect(parseBackup(JSON.parse(backupJson(before)))).toEqual(JSON.parse(JSON.stringify(before)))
  })

  it('rejects other files', () => {
    expect(parseBackup({ hello: 'world' })).toBeNull()
    expect(parseBackup(null)).toBeNull()
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { snapshot, useStore, type DataState } from '../store'
import { resetDevice, syncNow, useSync } from './sync'

/** A pretend GitHub repo holding one file. `onRead` runs while the app waits for the answer. */
function fakeRepo() {
  const repo = { text: null as string | null, version: 0, writes: 0, onRead: () => {}, onWrite: () => {} }
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    if (init.method === 'PUT') {
      const body = JSON.parse(init.body as string) as { content: string; sha?: string }
      if ((body.sha ?? null) !== (repo.text === null ? null : `v${repo.version}`)) return json({}, 409)
      repo.text = Buffer.from(body.content, 'base64').toString('utf8')
      repo.version++
      repo.writes++
      repo.onWrite()
      return json({})
    }
    if (!url.includes('/contents/')) return json({})
    const res = repo.text === null ? json({}, 404) : json({ content: Buffer.from(repo.text).toString('base64'), sha: `v${repo.version}`, size: repo.text.length })
    repo.onRead()
    return res
  })
  return repo
}

const s = () => useStore.getState()
const saved = (repo: { text: string | null }) => (JSON.parse(repo.text!) as { data: DataState }).data
const connect = () => useSync.getState().configure('me/planner-data', 'test-token')

beforeEach(() => {
  resetDevice()
  connect()
})
afterEach(() => vi.unstubAllGlobals())

describe('sync', () => {
  it('uploads, then brings the data to a new device, Arabic included', async () => {
    const repo = fakeRepo()
    s().addTask('ذاكر ساعة 📚', '2027-01-01', null)
    await syncNow()
    expect(useSync.getState().status).toBe('ok')
    resetDevice()
    connect()
    await syncNow()
    expect(s().tasks.map((t) => t.title)).toEqual(['ذاكر ساعة 📚'])
    expect(repo.writes).toBe(1)
  })

  it('never puts the token in the synced file', async () => {
    const repo = fakeRepo()
    s().addTask('Task', null, null)
    await syncNow()
    expect(repo.text).not.toContain('test-token')
  })

  it('merges again when another device wrote at the same moment', async () => {
    const repo = fakeRepo()
    s().addTask('first', null, null)
    await syncNow()
    const other = snapshot()
    other.tasks = [...other.tasks, { ...other.tasks[0], id: 'other', title: 'other device' }]
    s().addTask('second', null, null)
    repo.onRead = () => {
      repo.onRead = () => {}
      repo.text = JSON.stringify({ data: other })
      repo.version++
    }
    await syncNow()
    expect(saved(repo).tasks.map((t) => t.title).sort()).toEqual(['first', 'other device', 'second'])
  })
})

describe('reset', () => {
  it('stays empty, turns sync off, and leaves the repo alone', async () => {
    const repo = fakeRepo()
    s().addTask('Task', null, null)
    await syncNow()
    resetDevice()
    await syncNow()
    expect(s().tasks).toHaveLength(0)
    expect(useSync.getState().token).toBe('')
    expect(saved(repo).tasks).toHaveLength(1)
  })

  it('stays empty even when it happens in the middle of a sync', async () => {
    const repo = fakeRepo()
    s().addTask('Task', null, null)
    await syncNow()
    repo.onRead = resetDevice
    await syncNow()
    expect(s().tasks).toHaveLength(0)
    expect(useSync.getState().status).toBe('off')
    expect(saved(repo).tasks).toHaveLength(1)
  })
})

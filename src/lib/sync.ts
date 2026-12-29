import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Capacitor } from '@capacitor/core'
import { parseBackup, snapshot, useStore, type DataState } from '../store'
import { fingerprint, mergeData } from './merge'

/**
 * Sync through a file in a private GitHub repo (no extra account or server needed).
 * Each device merges its copy with the file and writes the result back.
 * The token is stored on this device only, never in the synced data or backups.
 */

const FILE = 'levelup-data.json'
const API = 'https://api.github.com'

interface SyncState {
  repo: string
  token: string
  lastSyncAt: string | null
  status: 'off' | 'idle' | 'syncing' | 'ok' | 'error'
  error: string | null
  configure: (repo: string, token: string) => void
  disconnect: () => void
}

export const useSync = create<SyncState>()(
  persist(
    (set) => ({
      repo: '',
      token: '',
      lastSyncAt: null,
      status: 'off',
      error: null,
      configure: (repo, token) => set({ repo: repo.trim().replace(/^https:\/\/github\.com\//, '').replace(/\/$/, ''), token: token.trim(), status: 'idle', error: null }),
      disconnect: () => set({ repo: '', token: '', lastSyncAt: null, status: 'off', error: null }),
    }),
    {
      name: 'levelup-sync',
      partialize: ({ repo, token, lastSyncAt }) => ({ repo, token, lastSyncAt }),
      onRehydrateStorage: () => (s) => {
        if (s && s.repo && s.token) s.status = 'idle'
      },
    },
  ),
)

export const isSyncConfigured = () => {
  const { repo, token } = useSync.getState()
  return !!repo && !!token
}

/**
 * Start over on this device only. Sync is turned off first: otherwise the next sync would
 * bring everything back. The copy in the repo and the other devices are not touched.
 */
export function resetDevice() {
  useSync.getState().disconnect()
  useStore.getState().resetAll()
}

class SyncError extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message)
  }
}

function friendly(status: number, fallback: string): string {
  if (status === 401) return 'The token is wrong or expired. Make a new one on GitHub.'
  if (status === 403) return 'The token is not allowed to read/write this repo. Give it "Contents: Read and write".'
  if (status === 404) return 'Repo not found. Check the name (owner/repo) and that the token can access it.'
  return fallback
}

async function gh(path: string, init: RequestInit = {}, accept = 'application/vnd.github+json'): Promise<Response> {
  const { token } = useSync.getState()
  return fetch(`${API}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: accept,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
}

const toBase64 = (text: string) => {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}
const fromBase64 = (b64: string) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)))

async function readRemote(): Promise<{ data: DataState | null; sha: string | null }> {
  const { repo } = useSync.getState()
  const res = await gh(`/repos/${repo}/contents/${FILE}`)
  if (res.status === 404) {
    // Either the file does not exist yet (fine) or the repo is not reachable (not fine).
    const repoRes = await gh(`/repos/${repo}`)
    if (!repoRes.ok) throw new SyncError(friendly(repoRes.status, `GitHub error ${repoRes.status}`), repoRes.status)
    return { data: null, sha: null }
  }
  if (!res.ok) throw new SyncError(friendly(res.status, `GitHub error ${res.status}`), res.status)
  const json = (await res.json()) as { content?: string; sha: string; size: number }
  let text = json.content ? fromBase64(json.content) : ''
  if (!text && json.size > 0) {
    // Files over 1 MB come without inline content: ask for the raw bytes instead.
    const raw = await gh(`/repos/${repo}/contents/${FILE}`, {}, 'application/vnd.github.raw+json')
    text = await raw.text()
  }
  const data = text ? parseBackup(JSON.parse(text)) : null
  if (text && !data) throw new SyncError(`${FILE} in the repo is not Level Up data.`)
  return { data, sha: json.sha }
}

function deviceName() {
  if (Capacitor.isNativePlatform()) return 'iPhone app'
  return /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone web' : 'web'
}

async function writeRemote(data: DataState, sha: string | null): Promise<'ok' | 'conflict'> {
  const { repo } = useSync.getState()
  const body = JSON.stringify({ app: 'level-up-2027', syncedAt: new Date().toISOString(), data }, null, 1)
  const res = await gh(`/repos/${repo}/contents/${FILE}`, {
    method: 'PUT',
    body: JSON.stringify({ message: `sync from ${deviceName()}`, content: toBase64(body), ...(sha ? { sha } : {}) }),
  })
  if (res.status === 409 || res.status === 422) return 'conflict'
  if (!res.ok) throw new SyncError(friendly(res.status, `GitHub error ${res.status}`), res.status)
  return 'ok'
}

let running: Promise<void> | null = null
let again = false
/** True while sync itself is writing merged data into the store (so it doesn't re-trigger itself). */
let applying = false

/** Pull, merge, push. Safe to call often: overlapping calls are coalesced. */
export function syncNow(): Promise<void> {
  if (!isSyncConfigured()) return Promise.resolve()
  if (running) {
    again = true
    return running
  }
  const { repo, token } = useSync.getState()
  /** Sync was turned off, or pointed at another repo, while we were waiting for GitHub. */
  const stale = () => useSync.getState().repo !== repo || useSync.getState().token !== token
  running = (async () => {
    useSync.setState({ status: 'syncing', error: null })
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data: remote, sha } = await readRemote()
        if (stale()) return
        const local = snapshot()
        const merged = remote ? mergeData(local, remote) : local
        if (fingerprint(merged) !== fingerprint(local)) {
          applying = true
          useStore.getState().replaceData(merged)
          applying = false
        }
        if (remote && fingerprint(merged) === fingerprint(remote)) break
        if ((await writeRemote(merged, sha)) === 'ok') break
        if (stale()) return
        // Someone else wrote in between: read again and re-merge.
      }
      if (stale()) return
      useSync.setState({ status: 'ok', lastSyncAt: new Date().toISOString() })
    } catch (e) {
      applying = false
      if (stale()) return
      const msg = e instanceof SyncError ? e.message : navigator.onLine ? 'Sync failed. Try again later.' : 'You are offline. Will sync when back online.'
      useSync.setState({ status: 'error', error: msg })
    } finally {
      running = null
      if (again) {
        again = false
        void syncNow()
      }
    }
  })()
  return running
}

/** Sync on start, when the app comes back to the foreground, when back online, and a few seconds after each change. */
export function startAutoSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = (ms = 3000) => {
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), ms)
  }
  const onVisible = () => document.visibilityState === 'visible' && soon(300)
  const onOnline = () => soon(500)

  const unsub = useStore.subscribe((s, prev) => {
    if (applying) return
    if (
      s.goals !== prev.goals ||
      s.tasks !== prev.tasks ||
      s.achievements !== prev.achievements ||
      s.xpEvents !== prev.xpEvents ||
      s.vision !== prev.vision ||
      s.settings !== prev.settings
    ) {
      soon()
    }
  })
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('online', onOnline)
  soon(500)
  return () => {
    clearTimeout(timer)
    unsub()
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('online', onOnline)
  }
}

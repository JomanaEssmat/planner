import { create } from 'zustand'
import type { LevelInfo } from './lib/xp'
import { uid } from './lib/id'

export interface Toast {
  id: string
  text: string
  tone: 'xp' | 'info' | 'error'
}

interface UiState {
  toasts: Toast[]
  levelUp: LevelInfo | null
  toast: (text: string, tone?: Toast['tone']) => void
  dismiss: (id: string) => void
  showLevelUp: (info: LevelInfo) => void
  closeLevelUp: () => void
}

export const useUi = create<UiState>()((set, get) => ({
  toasts: [],
  levelUp: null,
  toast: (text, tone = 'info') => {
    const id = uid()
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }))
    setTimeout(() => get().dismiss(id), 2600)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  showLevelUp: (info) => set({ levelUp: info }),
  closeLevelUp: () => set({ levelUp: null }),
}))

export const toast = (text: string, tone?: Toast['tone']) => useUi.getState().toast(text, tone)

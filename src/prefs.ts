import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Per-device preferences: look & feel and notification times. Not synced between devices. */

export type ThemeMode = 'system' | 'light' | 'dark'
export type AccentId = 'violet' | 'blue' | 'green' | 'orange' | 'pink'
export type FontId = 'rubik' | 'readex' | 'nunito' | 'jakarta'
export type TextSize = 'normal' | 'large'
export type NotifyLanguage = 'mix' | 'ar' | 'en'

export interface NotifyPrefs {
  enabled: boolean
  morning: string
  evening: string
  /** 0 = Sunday … 5 = Friday, 6 = Saturday */
  weeklyDay: number
  weekly: string
  language: NotifyLanguage
}

export const ACCENTS: { id: AccentId; label: string; hex: string }[] = [
  { id: 'violet', label: 'Violet', hex: '#7c5cff' },
  { id: 'blue', label: 'Blue', hex: '#3b82f6' },
  { id: 'green', label: 'Green', hex: '#10b981' },
  { id: 'orange', label: 'Orange', hex: '#f97316' },
  { id: 'pink', label: 'Pink', hex: '#ec4899' },
]

export const FONTS: { id: FontId; label: string; hint: string; family: string }[] = [
  { id: 'rubik', label: 'Rubik', hint: 'Friendly & soft', family: "'Rubik Variable'" },
  { id: 'readex', label: 'Readex Pro', hint: 'Made for easy reading', family: "'Readex Pro Variable'" },
  { id: 'nunito', label: 'Nunito', hint: 'Rounded & playful', family: "'Nunito Variable', 'Noto Sans Arabic Variable'" },
  { id: 'jakarta', label: 'Plus Jakarta', hint: 'Clean & modern', family: "'Plus Jakarta Sans Variable', 'Noto Sans Arabic Variable'" },
]

interface PrefsState {
  theme: ThemeMode
  accent: AccentId
  font: FontId
  textSize: TextSize
  notify: NotifyPrefs
  setPrefs: (patch: Partial<Omit<PrefsState, 'notify' | 'setPrefs' | 'setNotify'>>) => void
  setNotify: (patch: Partial<NotifyPrefs>) => void
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      theme: 'system',
      accent: 'violet',
      font: 'rubik',
      textSize: 'normal',
      notify: { enabled: false, morning: '08:30', evening: '21:00', weeklyDay: 5, weekly: '18:00', language: 'mix' },
      setPrefs: (patch) => set(patch),
      setNotify: (patch) => set((s) => ({ notify: { ...s.notify, ...patch } })),
    }),
    { name: 'levelup-prefs', version: 1 },
  ),
)

/** Applies theme, accent, font and text size to <html>. Returns a cleanup for the system-theme listener. */
export function applyPrefs(): () => void {
  const root = document.documentElement
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const apply = () => {
    const p = usePrefs.getState()
    const dark = p.theme === 'dark' || (p.theme === 'system' && media.matches)
    root.dataset.theme = dark ? 'dark' : 'light'
    root.dataset.accent = p.accent
    root.dataset.size = p.textSize
    root.style.setProperty('--app-font', `${FONTS.find((f) => f.id === p.font)?.family ?? "'Rubik Variable'"}, system-ui, sans-serif`)
    root.style.colorScheme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111318' : '#f5f4f0')
  }
  apply()
  media.addEventListener('change', apply)
  const unsub = usePrefs.subscribe(apply)
  return () => {
    media.removeEventListener('change', apply)
    unsub()
  }
}

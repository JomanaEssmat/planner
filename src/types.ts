export type Quarter = 'Year' | 'Q1' | 'Q2' | 'Q3' | 'Q4'

export type Category = 'career' | 'learning' | 'projects' | 'health' | 'personal' | 'finance'

export interface Milestone {
  id: string
  title: string
  done: boolean
  doneAt?: string
  /** When it was last ticked or unticked; sync keeps the newest. */
  doneSetAt?: string
}

export interface Goal {
  id: string
  title: string
  why: string
  emoji: string
  category: Category
  quarter: Quarter
  milestones: Milestone[]
  createdAt: string
  /** Bumped on every change; sync keeps the newest copy. */
  updatedAt: string
  completedAt?: string
}

export interface Task {
  id: string
  title: string
  /** Local day key YYYY-MM-DD, or null for "someday". */
  date: string | null
  goalId: string | null
  done: boolean
  doneAt?: string
  /** When it was last ticked or unticked; sync keeps the newest. */
  doneSetAt?: string
  createdAt: string
  updatedAt: string
}

export type AchievementType =
  | 'project'
  | 'certificate'
  | 'problem-solving'
  | 'hackathon'
  | 'open-source'
  | 'experience'
  | 'content'
  | 'skill'

export interface Achievement {
  id: string
  type: AchievementType
  title: string
  /** Day key YYYY-MM-DD. */
  date: string
  fields: Record<string, string>
  createdAt: string
  updatedAt: string
}

/** Every XP gain is logged: it drives total XP, levels, streaks and the heatmap. */
export interface XpEvent {
  id: string
  amount: number
  reason: string
  /** What earned it, e.g. "task:<id>". Undoing the thing removes its events. */
  ref: string
  at: string
  day: string
}

export interface Vision {
  statement: string
  word: string
  updatedAt?: string
}

export interface Settings {
  name: string
  showArabicQuotes: boolean
  customQuotes: string[]
  updatedAt?: string
}

import type { Category, Quarter } from '../types'
import type { NewGoal } from '../store'

export const CATEGORIES: { id: Category; label: string; emoji: string; color: string }[] = [
  { id: 'career', label: 'Career', emoji: '💼', color: 'text-sky-300 bg-sky-500/15' },
  { id: 'learning', label: 'Learning', emoji: '📚', color: 'text-amber-300 bg-amber-500/15' },
  { id: 'projects', label: 'Projects', emoji: '🛠️', color: 'text-violet-300 bg-violet-500/15' },
  { id: 'health', label: 'Health', emoji: '💪', color: 'text-emerald-300 bg-emerald-500/15' },
  { id: 'personal', label: 'Personal', emoji: '🌱', color: 'text-pink-300 bg-pink-500/15' },
  { id: 'finance', label: 'Finance', emoji: '💰', color: 'text-yellow-300 bg-yellow-500/15' },
]

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<Category, (typeof CATEGORIES)[number]>

export const QUARTERS: { id: Quarter; label: string; hint: string }[] = [
  { id: 'Year', label: 'Whole year', hint: 'Jan – Dec' },
  { id: 'Q1', label: 'Q1', hint: 'Jan – Mar' },
  { id: 'Q2', label: 'Q2', hint: 'Apr – Jun' },
  { id: 'Q3', label: 'Q3', hint: 'Jul – Sep' },
  { id: 'Q4', label: 'Q4', hint: 'Oct – Dec' },
]

export const GOAL_EMOJIS = ['🎯', '🚀', '💼', '🧠', '☁️', '🌍', '🏗️', '📚', '💪', '💰', '🏆', '✍️', '🎓', '🧘', '🌙', '❤️', '🔥', '⚡']

/** Starter goals for a CS graduate: tap one to pre-fill the form, then make it yours. */
export const GOAL_IDEAS: NewGoal[] = [
  {
    title: 'Land my first software engineering job',
    emoji: '💼',
    category: 'career',
    quarter: 'Year',
    why: 'Start my career and become financially independent.',
    milestones: ['Polish my CV and LinkedIn', 'Build a portfolio website', 'Apply to 50 companies', 'Do 10 mock interviews', 'Get an offer 🎉'],
  },
  {
    title: 'Solve 300 problems on LeetCode',
    emoji: '🧠',
    category: 'learning',
    quarter: 'Year',
    why: 'Be confident in coding interviews.',
    milestones: ['50 problems', '100 problems', '150 problems', '200 problems', '300 problems'],
  },
  {
    title: 'Build & ship 3 portfolio projects',
    emoji: '🚀',
    category: 'projects',
    quarter: 'Year',
    why: 'Show real skills, not just certificates.',
    milestones: ['Project 1 live', 'Project 2 live', 'Project 3 live', 'Write a README + demo video for each'],
  },
  {
    title: 'Get a cloud certification',
    emoji: '☁️',
    category: 'learning',
    quarter: 'Q2',
    why: 'Cloud skills are in demand everywhere.',
    milestones: ['Pick the certificate', 'Finish the course', 'Do 3 practice exams', 'Pass the exam'],
  },
  {
    title: 'Make my first open-source contributions',
    emoji: '🌍',
    category: 'projects',
    quarter: 'Q3',
    why: 'Work on real codebases with real developers.',
    milestones: ['Find 3 repos I use', 'First merged PR', '5 merged PRs'],
  },
  {
    title: 'Learn system design',
    emoji: '🏗️',
    category: 'learning',
    quarter: 'Q3',
    why: 'Think like a senior engineer.',
    milestones: ['Read a system design book', 'Design 5 classic systems', 'Explain one in a blog post'],
  },
  {
    title: 'Work out 3 times a week',
    emoji: '💪',
    category: 'health',
    quarter: 'Year',
    why: 'A strong body keeps a sharp mind.',
    milestones: ['1 month streak', '3 months streak', '6 months streak', '12 months streak'],
  },
  {
    title: 'Read 12 books',
    emoji: '📚',
    category: 'personal',
    quarter: 'Year',
    why: 'One book a month, for a full year.',
    milestones: ['3 books', '6 books', '9 books', '12 books'],
  },
]

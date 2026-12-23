import type { DataState } from '../store'
import type { NotifyPrefs } from '../prefs'
import { addDays, fromKey, TARGET_YEAR, todayKey, toKey } from './dates'
import { ARABIC_QUOTES, ENGLISH_QUOTES, quoteOfTheDay } from './quotes'
import { currentStreak, xpByDay } from './xp'

export interface PlannedNotification {
  at: Date
  title: string
  body: string
  kind: 'morning' | 'evening' | 'weekly' | 'newyear'
}

/** iOS keeps at most 64 pending local notifications per app. */
const MAX = 60

function at(dayKey: string, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  const d = fromKey(dayKey)
  d.setHours(h || 0, m || 0, 0, 0)
  return d
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * Everything to schedule for the next `days` days, built from the current data.
 * Re-run whenever data or settings change: future messages then reflect the latest tasks and streak.
 */
export function buildSchedule(data: DataState, prefs: NotifyPrefs, now = new Date(), days = 14): PlannedNotification[] {
  const today = todayKey()
  const custom = data.settings.customQuotes
  const pools = {
    ar: [...ARABIC_QUOTES, ...custom],
    en: [...ENGLISH_QUOTES, ...custom],
  }
  const activeToday = (xpByDay(data.xpEvents).get(today) ?? 0) > 0
  const streak = currentStreak(data.xpEvents, today)
  const open = data.tasks.filter((t) => !t.done)
  const name = data.settings.name.trim()

  const out: PlannedNotification[] = []
  for (let d = 0; d < days; d++) {
    const day = addDays(today, d)
    // "mix" alternates Arabic and English day by day.
    const ar = prefs.language === 'ar' || (prefs.language === 'mix' && fromKey(day).getDate() % 2 === 0)
    const quote = quoteOfTheDay(ar ? pools.ar : pools.en, day)

    // ☀️ Morning: today's quests + quote of the day
    const due = open.filter((t) => t.date === day).length
    const overdue = d === 0 ? open.filter((t) => t.date !== null && t.date < today).length : 0
    const quests = due + overdue
    let title: string
    if (ar) title = quests > 0 ? `☀️ صباح الخير! عندك ${quests} ${quests === 1 ? 'مهمة' : 'مهام'} النهارده` : `☀️ صباح الخير${name ? ` يا ${name}` : ''}!`
    else title = quests > 0 ? `☀️ Good morning! ${plural(quests, 'quest')} today` : `☀️ Good morning${name ? `, ${name}` : ''}!`
    out.push({ at: at(day, prefs.morning), title, body: quote, kind: 'morning' })

    // 🔥 Evening: protect the streak (skipped today if something is already done)
    if (!(d === 0 && activeToday)) {
      const s = d === 0 ? streak : 0
      out.push({
        at: at(day, prefs.evening),
        kind: 'evening',
        title: ar
          ? s > 0
            ? `🔥 متكسرش الـ streak بتاعك (${s} يوم)!`
            : '🌙 عملت إيه النهارده؟'
          : s > 0
            ? `🔥 Don't break your ${s}-day streak!`
            : '🌙 Did you level up today?',
        body: ar ? 'خلّص مهمة واحدة بس قبل ما تنام 💪' : 'Finish just one quest before you sleep 💪',
      })
    }

    // 📝 Weekly review
    if (fromKey(day).getDay() === prefs.weeklyDay) {
      out.push({
        at: at(day, prefs.weekly),
        kind: 'weekly',
        title: ar ? '📝 وقت مراجعة الأسبوع' : '📝 Weekly review time',
        body: ar ? 'إيه اللي اتعمل؟ وإيه أهم حاجة الأسبوع الجاي؟' : "What went well? What's the focus for next week?",
      })
    }
  }

  // 🎆 New year kick-off
  const newYear = new Date(TARGET_YEAR, 0, 1, 0, 0, 0)
  if (newYear > now && toKey(newYear) <= addDays(today, days)) {
    out.push({ at: newYear, kind: 'newyear', title: `🎆 Welcome to ${TARGET_YEAR}!`, body: 'سنتك بدأت. Your plan starts now 🚀' })
  }

  return out
    .filter((n) => n.at > now)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MAX)
}

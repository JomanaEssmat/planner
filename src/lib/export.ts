import type { Achievement, Goal, Vision } from '../types'
import type { DataState } from '../store'
import { TEMPLATES, TEMPLATE_BY_TYPE } from './templates'
import { fromKey, todayKey } from './dates'

const byDateDesc = (a: Achievement, b: Achievement) => b.date.localeCompare(a.date)
const monthYear = (key: string) => fromKey(key).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })

/** Everything, grouped by type: the "brag document" to read before interviews and reviews. */
export function bragDocument(achievements: Achievement[], goals: Goal[], vision: Vision, name: string): string {
  const out: string[] = [`# ${name ? `${name}'s ` : ''}Brag Document`, '', `_Generated ${todayKey()} with Level Up 2027_`, '']
  if (vision.statement || vision.word) {
    out.push('## 2027 Vision', '')
    if (vision.word) out.push(`**Word of the year:** ${vision.word}`, '')
    if (vision.statement) out.push(vision.statement, '')
  }
  for (const tpl of TEMPLATES) {
    const items = achievements.filter((a) => a.type === tpl.type).sort(byDateDesc)
    if (items.length === 0) continue
    out.push(`## ${tpl.emoji} ${tpl.section}`, '')
    for (const a of items) {
      out.push(`### ${a.title} (${monthYear(a.date)})`)
      for (const f of tpl.fields) {
        const val = a.fields[f.key]?.trim()
        if (val) out.push(`- **${f.label}:** ${val}`)
      }
      out.push('')
    }
  }
  const done = goals.filter((g) => g.completedAt)
  if (done.length) {
    out.push('## 🎯 Goals completed', '')
    for (const g of done) out.push(`- ${g.emoji} ${g.title}`)
    out.push('')
  }
  return out.join('\n')
}

/** Resume-ready bullet points, grouped by type. */
export function cvBullets(achievements: Achievement[]): string {
  const out: string[] = []
  for (const tpl of TEMPLATES) {
    const items = achievements.filter((a) => a.type === tpl.type).sort(byDateDesc)
    if (items.length === 0) continue
    out.push(tpl.section.toUpperCase())
    for (const a of items) out.push(`• ${tpl.cv(a)}`)
    out.push('')
  }
  return out.join('\n').trim()
}

export const cvLine = (a: Achievement) => TEMPLATE_BY_TYPE[a.type].cv(a)
export const linkedInPost = (a: Achievement) => TEMPLATE_BY_TYPE[a.type].post(a)

export function backupJson(data: DataState): string {
  return JSON.stringify({ app: 'level-up-2027', exportedAt: new Date().toISOString(), data }, null, 2)
}

export function downloadFile(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Clipboard API needs HTTPS, so fall back to the old way when testing over the LAN. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // fall through to the fallback
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  const ok = document.execCommand('copy')
  ta.remove()
  return ok
}

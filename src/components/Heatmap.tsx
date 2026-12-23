import { useMemo } from 'react'
import type { XpEvent } from '../types'
import { addDays, fromKey, todayKey } from '../lib/dates'
import { xpByDay } from '../lib/xp'

const shade = (xp: number) => {
  if (xp <= 0) return 'bg-white/[0.06]'
  if (xp < 25) return 'bg-emerald-900'
  if (xp < 60) return 'bg-emerald-700'
  if (xp < 120) return 'bg-emerald-500'
  return 'bg-emerald-300'
}

/** GitHub-style contribution graph of XP per day. */
export function Heatmap({ events, weeks = 18 }: { events: XpEvent[]; weeks?: number }) {
  const { cells, activeDays } = useMemo(() => {
    const byDay = xpByDay(events)
    const today = todayKey()
    const start = addDays(today, -(weeks - 1) * 7 - fromKey(today).getDay())
    const cells = Array.from({ length: weeks * 7 }, (_, i) => {
      const key = addDays(start, i)
      return { key, xp: byDay.get(key) ?? 0, future: key > today }
    })
    const activeDays = cells.filter((c) => c.xp > 0).length
    return { cells, activeDays }
  }, [events, weeks])

  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
        {cells.map((c) => (
          <div
            key={c.key}
            title={`${c.key}: ${c.xp} XP`}
            className={`aspect-square rounded-[4px] ${c.future ? 'bg-transparent' : shade(c.xp)}`}
          />
        ))}
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
        <span>
          {activeDays} active day{activeDays === 1 ? '' : 's'} in {weeks} weeks
        </span>
        <span className="flex items-center gap-1">
          Less
          {[0, 10, 30, 80, 150].map((x) => (
            <span key={x} className={`h-2.5 w-2.5 rounded-[3px] ${shade(x)}`} />
          ))}
          More
        </span>
      </div>
    </div>
  )
}

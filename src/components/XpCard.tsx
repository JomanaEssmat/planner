import { useMemo, type ReactNode } from 'react'
import { useStore } from '../store'
import { currentStreak, levelInfo, totalXp } from '../lib/xp'
import { ProgressBar } from './ui'

export function XpCard() {
  const xpEvents = useStore((s) => s.xpEvents)
  const winCount = useStore((s) => s.achievements.length)
  const { xp, lvl, streak } = useMemo(() => {
    const xp = totalXp(xpEvents)
    return { xp, lvl: levelInfo(xp), streak: currentStreak(xpEvents) }
  }, [xpEvents])

  return (
    <div className="card">
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent/15 text-3xl">{lvl.emoji}</div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-lg font-bold text-fg">{lvl.title}</p>
            <p className="shrink-0 text-sm font-semibold text-accent">Level {lvl.level}</p>
          </div>
          <ProgressBar value={lvl.progress} className="mt-2" color="bg-xp" />
          <p className="mt-1.5 text-[13px] text-muted">
            {lvl.span - lvl.into} XP to level {lvl.level + 1}
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-2xl bg-surface-2/70 py-3 text-center">
        <Stat value={xp} label="Total XP" emoji="⚡" />
        <Stat value={streak} label="Day streak" emoji={streak > 0 ? '🔥' : '🩶'} />
        <Stat value={winCount} label="Wins" emoji="🏆" />
      </div>
    </div>
  )
}

function Stat({ value, label, emoji }: { value: number; label: string; emoji: ReactNode }) {
  return (
    <div>
      <div className="text-xl font-bold text-fg">
        <span className="mr-1 text-base">{emoji}</span>
        {value}
      </div>
      <div className="text-[13px] text-muted">{label}</div>
    </div>
  )
}

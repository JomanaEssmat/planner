import { useMemo, type ReactNode } from 'react'
import { Flame, Trophy, Zap } from 'lucide-react'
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
    <div className="card relative overflow-hidden">
      <div className="pointer-events-none absolute -top-10 -right-10 h-40 w-40 rounded-full bg-fuchsia-500/20 blur-3xl" />
      <div className="flex items-center gap-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-3xl shadow-lg shadow-violet-500/30">
          {lvl.emoji}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">Level {lvl.level}</p>
          <p className="truncate text-xl font-extrabold text-white">{lvl.title}</p>
          <ProgressBar value={lvl.progress} className="mt-2" gradient="from-amber-300 to-orange-500" />
          <p className="mt-1 text-xs text-gray-400">
            {lvl.into} / {lvl.span} XP to level {lvl.level + 1}
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <Stat icon={<Zap size={16} className="text-amber-300" />} value={xp} label="Total XP" />
        <Stat icon={<Flame size={16} className={streak > 0 ? 'text-orange-400' : 'text-gray-500'} />} value={streak} label="Day streak" />
        <Stat icon={<Trophy size={16} className="text-yellow-300" />} value={winCount} label="Wins" />
      </div>
    </div>
  )
}

function Stat({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <div className="rounded-2xl bg-black/20 py-2.5">
      <div className="flex items-center justify-center gap-1 text-lg font-bold text-white">
        {icon}
        {value}
      </div>
      <div className="text-[11px] text-gray-400">{label}</div>
    </div>
  )
}

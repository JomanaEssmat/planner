import { useEffect } from 'react'
import { useStore } from '../store'
import { useUi } from '../ui'
import { celebrate, levelUpFx } from '../lib/fx'
import { haptic } from '../lib/native'
import { levelInfo, totalXp } from '../lib/xp'

/** Watches XP gains: shows a toast and confetti, and the level-up screen when a level is crossed. */
export function Celebrations() {
  const toasts = useUi((s) => s.toasts)
  const levelUp = useUi((s) => s.levelUp)
  const closeLevelUp = useUi((s) => s.closeLevelUp)

  useEffect(
    () =>
      useStore.subscribe((s, prev) => {
        if (!s.lastAward || s.lastAward === prev.lastAward) return
        const { amount, reason, size } = s.lastAward
        const before = levelInfo(totalXp(prev.xpEvents))
        const after = levelInfo(totalXp(s.xpEvents))
        useUi.getState().toast(`+${amount} XP · ${reason}`, 'xp')
        if (after.level > before.level) {
          haptic('success')
          levelUpFx()
          useUi.getState().showLevelUp(after)
        } else {
          celebrate(size)
        }
      }),
    [],
  )

  return (
    <>
      <div className="safe-top pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            dir="auto"
            className={`animate-pop rounded-full px-4 py-2.5 text-[15px] font-semibold shadow-lg ${
              t.tone === 'xp' ? 'bg-amber-400 text-black' : t.tone === 'error' ? 'bg-bad text-white' : 'bg-fg text-bg'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {levelUp && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-6 backdrop-blur-sm" onClick={closeLevelUp}>
          <div className="w-full max-w-sm animate-pop rounded-[32px] border border-line bg-surface p-8 text-center shadow-2xl">
            <p className="text-sm font-bold tracking-[0.25em] text-accent uppercase">Level up!</p>
            <div className="my-4 animate-float text-7xl">{levelUp.emoji}</div>
            <p className="text-4xl font-bold text-fg">Level {levelUp.level}</p>
            <p className="mt-1 text-lg font-medium text-muted">{levelUp.title}</p>
            <p dir="rtl" className="mt-4 text-lg text-fg">
              عاش يا وحش! كمّل كده 🔥
            </p>
            <button className="btn-primary mt-6 w-full" onClick={closeLevelUp}>
              Let's go 🚀
            </button>
          </div>
        </div>
      )}
    </>
  )
}

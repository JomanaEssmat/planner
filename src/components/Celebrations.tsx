import { useEffect } from 'react'
import { useStore } from '../store'
import { useUi } from '../ui'
import { celebrate, levelUpFx } from '../lib/fx'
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
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-4 safe-top">
        {toasts.map((t) => (
          <div
            key={t.id}
            dir="auto"
            className={`animate-pop rounded-full px-4 py-2 text-sm font-bold shadow-xl ${
              t.tone === 'xp'
                ? 'bg-gradient-to-r from-amber-300 to-orange-400 text-black'
                : t.tone === 'error'
                  ? 'bg-rose-500 text-white'
                  : 'bg-white text-black'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {levelUp && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-6 backdrop-blur" onClick={closeLevelUp}>
          <div className="w-full max-w-sm animate-pop rounded-3xl border border-amber-300/30 bg-gradient-to-b from-violet-600/40 to-panel p-8 text-center shadow-2xl">
            <p className="text-sm font-black uppercase tracking-[0.3em] text-amber-300">Level up!</p>
            <div className="my-4 animate-float text-7xl">{levelUp.emoji}</div>
            <p className="text-4xl font-black text-white">Level {levelUp.level}</p>
            <p className="mt-1 text-lg font-semibold text-violet-200">{levelUp.title}</p>
            <p dir="rtl" className="mt-4 text-gray-300">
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

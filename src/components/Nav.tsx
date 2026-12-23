import { Home, Target, Trophy, User } from 'lucide-react'

export type Tab = 'today' | 'plan' | 'wins' | 'me'

const TABS: { id: Tab; label: string; Icon: typeof Home }[] = [
  { id: 'today', label: 'Today', Icon: Home },
  { id: 'plan', label: 'Plan', Icon: Target },
  { id: 'wins', label: 'Wins', Icon: Trophy },
  { id: 'me', label: 'Me', Icon: User },
]

export function Nav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 px-4 pt-2">
      <div className="mx-auto flex max-w-md items-center justify-around rounded-3xl border border-white/10 bg-panel/90 p-1.5 shadow-2xl shadow-black/50 backdrop-blur-xl">
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition active:scale-90 ${
                active ? 'bg-gradient-to-br from-violet-500/30 to-fuchsia-500/20 text-white' : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2.5 : 2} />
              {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

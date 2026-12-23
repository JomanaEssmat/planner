import { Home, Target, Trophy, User } from 'lucide-react'

export type Tab = 'today' | 'plan' | 'wins' | 'me'

const TABS: { id: Tab; label: string; Icon: typeof Home }[] = [
  { id: 'today', label: 'Today', Icon: Home },
  { id: 'plan', label: 'Plan', Icon: Target },
  { id: 'wins', label: 'Wins', Icon: Trophy },
  { id: 'me', label: 'Me', Icon: User },
]

/** iOS-style tab bar pinned to the bottom edge. */
export function Nav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-2xl">
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-1 pt-2.5 pb-1 text-xs font-semibold transition active:scale-90 ${
                active ? 'text-accent' : 'text-subtle hover:text-muted'
              }`}
            >
              <Icon size={24} strokeWidth={active ? 2.4 : 1.9} />
              {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}

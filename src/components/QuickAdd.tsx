import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Modal } from './ui'
import { TaskForm } from './tasks'
import { GoalForm } from './GoalForm'
import { WinForm } from './WinForm'

type Mode = 'menu' | 'task' | 'win' | 'goal' | null

/** The "+" button within thumb reach, on every screen. */
export function QuickAdd() {
  const [mode, setMode] = useState<Mode>(null)
  const close = () => setMode(null)

  return (
    <>
      <button
        onClick={() => setMode('menu')}
        aria-label="Add"
        className="fixed right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-black/20 transition active:scale-90"
        style={{ bottom: 'calc(5.25rem + env(safe-area-inset-bottom))' }}
      >
        <Plus size={28} strokeWidth={2.5} />
      </button>

      {mode === 'menu' && (
        <Modal open onClose={close} title="Add">
          <div className="space-y-2">
            <MenuItem emoji="✅" title="Task" hint="Something to do. +10 XP when done" onClick={() => setMode('task')} />
            <MenuItem emoji="🏆" title="Win" hint="A project, certificate, contest, skill…" onClick={() => setMode('win')} />
            <MenuItem emoji="🎯" title="Goal" hint="A big target for 2027, with milestones" onClick={() => setMode('goal')} />
          </div>
        </Modal>
      )}
      {mode === 'task' && (
        <Modal open onClose={close} title="New task">
          <TaskForm onDone={close} />
        </Modal>
      )}
      {mode === 'win' && <WinForm win={null} onClose={close} />}
      {mode === 'goal' && <GoalForm goal={null} onClose={close} />}
    </>
  )
}

function MenuItem({ emoji, title, hint, onClick }: { emoji: string; title: string; hint: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex w-full items-center gap-4 rounded-2xl bg-surface-2 p-4 text-left transition active:scale-[0.98]">
      <span className="text-3xl">{emoji}</span>
      <span>
        <span className="block text-[17px] font-semibold text-fg">{title}</span>
        <span className="block text-[14px] text-muted">{hint}</span>
      </span>
    </button>
  )
}

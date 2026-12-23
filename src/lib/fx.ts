import confetti from 'canvas-confetti'
import type { CelebrationSize } from '../store'

const COLORS = ['#a78bfa', '#f472b6', '#fbbf24', '#34d399', '#60a5fa']

export function celebrate(size: CelebrationSize) {
  const base = { colors: COLORS, disableForReducedMotion: true, zIndex: 100 }
  if (size === 'small') {
    confetti({ ...base, particleCount: 35, spread: 60, startVelocity: 30, scalar: 0.8, origin: { y: 0.75 } })
    return
  }
  if (size === 'big') {
    confetti({ ...base, particleCount: 70, angle: 60, spread: 65, origin: { x: 0, y: 0.7 } })
    confetti({ ...base, particleCount: 70, angle: 120, spread: 65, origin: { x: 1, y: 0.7 } })
    return
  }
  const end = Date.now() + 1400
  const frame = () => {
    confetti({ ...base, particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.65 } })
    confetti({ ...base, particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.65 } })
    if (Date.now() < end) requestAnimationFrame(frame)
  }
  frame()
}

export function levelUpFx() {
  celebrate('huge')
  confetti({ colors: COLORS, particleCount: 160, spread: 120, startVelocity: 45, origin: { y: 0.45 }, disableForReducedMotion: true, zIndex: 100 })
}

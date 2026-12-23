import { useEffect, useState } from 'react'
import { Nav, type Tab } from './components/Nav'
import { Celebrations } from './components/Celebrations'
import { QuickAdd } from './components/QuickAdd'
import { Today } from './pages/Today'
import { Plan } from './pages/Plan'
import { Wins } from './pages/Wins'
import { Me } from './pages/Me'
import { startAutoSync } from './lib/sync'
import { startNativeServices } from './lib/native'

const TABS: Tab[] = ['today', 'plan', 'wins', 'me']

/** Hash routing (#plan, #wins…) works on GitHub Pages and inside the iPhone app without server config. */
function readHash(): Tab {
  const h = window.location.hash.slice(1) as Tab
  return TABS.includes(h) ? h : 'today'
}

export default function App() {
  const [tab, setTab] = useState<Tab>(readHash)

  useEffect(() => {
    const onHash = () => {
      setTab(readHash())
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => startAutoSync(), [])
  useEffect(() => startNativeServices(), [])

  useEffect(() => {
    // Ask the browser not to clear saved data when storage runs low.
    navigator.storage?.persist?.().catch(() => {})
  }, [])

  const go = (t: Tab) => {
    if (t === tab) window.scrollTo({ top: 0, behavior: 'smooth' })
    else window.location.hash = t
  }

  return (
    <>
      <main className="safe-top pb-nav mx-auto max-w-2xl px-4">
        {tab === 'today' && <Today go={go} />}
        {tab === 'plan' && <Plan />}
        {tab === 'wins' && <Wins />}
        {tab === 'me' && <Me />}
      </main>
      <QuickAdd />
      <Nav tab={tab} onChange={go} />
      <Celebrations />
    </>
  )
}

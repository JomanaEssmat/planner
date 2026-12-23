import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { registerSW } from 'virtual:pwa-register'
import { applyPrefs } from './prefs'
import './index.css'
import App from './App'

// Apply theme before the first paint, so there is no flash of the wrong colours.
applyPrefs()

// Offline support + automatic updates for the website. The iPhone app ships its files inside the app instead.
if (!Capacitor.isNativePlatform()) registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

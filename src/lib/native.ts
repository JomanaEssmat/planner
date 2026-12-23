import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { App as CapApp } from '@capacitor/app'
import { snapshot, useStore } from '../store'
import { usePrefs } from '../prefs'
import { buildSchedule } from './schedule'

/** Everything that only exists inside the iPhone app (Capacitor): local notifications and haptics. */

export const isNative = () => Capacitor.isNativePlatform()

export async function notificationPermission(): Promise<'granted' | 'denied' | 'prompt'> {
  if (!isNative()) return 'denied'
  const p = await LocalNotifications.checkPermissions()
  return p.display === 'granted' ? 'granted' : p.display === 'denied' ? 'denied' : 'prompt'
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNative()) return false
  const p = await LocalNotifications.requestPermissions()
  return p.display === 'granted'
}

let queue: Promise<void> = Promise.resolve()

/** Cancel everything pending and schedule the next two weeks again from the current data. */
export function rescheduleNotifications(): Promise<void> {
  if (!isNative()) return Promise.resolve()
  queue = queue.then(async () => {
    try {
      const pending = await LocalNotifications.getPending()
      if (pending.notifications.length) {
        await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
      }
      const prefs = usePrefs.getState().notify
      if (!prefs.enabled || (await notificationPermission()) !== 'granted') return
      const plan = buildSchedule(snapshot(), prefs)
      if (plan.length === 0) return
      await LocalNotifications.schedule({
        notifications: plan.map((n, i) => ({
          id: i + 1,
          title: n.title,
          body: n.body,
          schedule: { at: n.at, allowWhileIdle: true },
        })),
      })
    } catch (e) {
      console.warn('Could not schedule notifications', e)
    }
  })
  return queue
}

export async function sendTestNotification() {
  if (!isNative()) return
  await LocalNotifications.schedule({
    notifications: [{ id: 999, title: '⚡ Level Up', body: 'الإشعارات شغالة! Notifications are working 🎉', schedule: { at: new Date(Date.now() + 3000) } }],
  })
}

export function haptic(kind: 'light' | 'success') {
  if (!isNative()) return
  void (kind === 'success' ? Haptics.notification({ type: NotificationType.Success }) : Haptics.impact({ style: ImpactStyle.Light }))
}

/** Keep the schedule fresh: on start, when the app returns to the foreground, and after data or settings change. */
export function startNativeServices(): () => void {
  if (!isNative()) return () => {}
  let timer: ReturnType<typeof setTimeout> | undefined
  const soon = () => {
    clearTimeout(timer)
    timer = setTimeout(() => void rescheduleNotifications(), 1500)
  }
  const unsubData = useStore.subscribe((s, prev) => {
    if (s.tasks !== prev.tasks || s.xpEvents !== prev.xpEvents || s.settings !== prev.settings) soon()
  })
  const unsubPrefs = usePrefs.subscribe((s, prev) => {
    if (s.notify !== prev.notify) soon()
  })
  const listener = CapApp.addListener('appStateChange', ({ isActive }) => isActive && soon())
  void rescheduleNotifications()
  return () => {
    clearTimeout(timer)
    unsubData()
    unsubPrefs()
    void listener.then((l) => l.remove())
  }
}

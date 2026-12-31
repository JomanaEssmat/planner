// The only file that talks to the iPhone's notification system.
// These are local reminders: the phone keeps them itself. They need no internet and no server.

import * as Notifications from 'expo-notifications';

import type { Reminder } from '@/logic/reminders';

export type Permission = 'yes' | 'no' | 'unasked';

const TEST = 'test';

// Show reminders even when the app is open on the screen.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const read = (answer: Notifications.NotificationPermissionsStatus): Permission =>
  answer.granted ? 'yes' : answer.canAskAgain ? 'unasked' : 'no';

export async function readPermission(): Promise<Permission> {
  return read(await Notifications.getPermissionsAsync());
}

// The iPhone shows its question only once. After "Don't Allow" it can only be changed in Settings.
export async function askPermission(): Promise<Permission> {
  return read(
    await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })
  );
}

let latest: Reminder[] = [];
let queue: Promise<void> = Promise.resolve();

// Makes the phone hold exactly this list. Runs one at a time, and skips lists that are already old.
export function setReminders(list: Reminder[]): Promise<void> {
  latest = list;
  const run = queue.then(async () => {
    if (list !== latest) return;
    const waiting = await Notifications.getAllScheduledNotificationsAsync();
    const wanted = new Set(list.map((reminder) => reminder.id));
    for (const { identifier } of waiting) {
      if (identifier !== TEST && !wanted.has(identifier)) {
        await Notifications.cancelScheduledNotificationAsync(identifier);
      }
    }
    for (const { id, at, title, body } of list) {
      // The same id replaces the old reminder, so nothing rings twice.
      if (at <= new Date()) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: { title, body, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
  });
  queue = run.catch(() => {});
  return run;
}

export async function sendTest(title: string, body: string) {
  await Notifications.scheduleNotificationAsync({
    identifier: TEST,
    content: { title, body, sound: true },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 },
  });
}

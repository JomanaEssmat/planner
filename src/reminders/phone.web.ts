// The browser preview has no phone reminders. This stand-in only lets the screens work there.

import type { Reminder } from '@/logic/reminders';

export type Permission = 'yes' | 'no' | 'unasked';

// Open the preview with ?deny in the address to see what happens after 'Don't Allow'.
const refuses = new URLSearchParams(window.location.search).has('deny');

let permission: Permission = 'unasked';

export const readPermission = async (): Promise<Permission> => permission;

export async function askPermission(): Promise<Permission> {
  permission = refuses ? 'no' : 'yes';
  return permission;
}

export async function setReminders(list: Reminder[]) {
  (globalThis as { previewReminders?: Reminder[] }).previewReminders = list;
}

export async function sendTest(_title: string, _body: string) {}

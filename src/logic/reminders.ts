// Decides which reminders the phone should hold, and what each one says.
// It only makes a list. Handing the list to the phone happens in src/reminders/phone.ts.

import type { Goal, Milestone, Task } from '../db/queries.ts';
import type { Strings } from '../i18n/strings.ts';
import type { StyleName } from '../theme/styles.ts';
import { addDays, dayKey, momentOf } from './dates.ts';
import { planToday } from './today.ts';

export type Reminder = { id: string; at: Date; title: string; body: string };

// An iPhone keeps at most 64 waiting reminders for one app. We stay a little under.
export const MOST_REMINDERS = 60;

// Morning and evening reminders are prepared two weeks ahead.
// Every time the app opens, the list is made again.
const DAYS_AHEAD = 14;

type Input = {
  tasks: Task[];
  goals: Goal[];
  milestones: Milestone[];
  t: Strings;
  styleName: StyleName;
  morning: string | null; // a time like "08:30", or null when it is off
  evening: string | null;
  now: Date;
};

// The reason comes first, then a few words in the tone of the chosen style.
export function reminderBody(
  goal: { title: string; why: string } | undefined,
  here: Milestone | undefined, // the big stop this line is at now
  t: Strings,
  styleName: StyleName
) {
  const parts = [];
  if (goal) parts.push(goal.why ? t.reminderWhy(goal.why) : t.reminderLine(goal.title));
  if (here?.target && here.progress > 0) parts.push(t.reminderProgress(here.progress, here.target));
  parts.push(t.tone[styleName]);
  return parts.join('\n');
}

// The first big stop that isn't reached yet.
export const hereOn = (milestones: Milestone[], goalId: string | null | undefined) =>
  milestones.find((stop) => stop.goalId === goalId && !stop.completedAt);

export function planReminders({ tasks, goals, milestones, t, styleName, morning, evening, now }: Input): Reminder[] {
  const today = dayKey(now);
  const open = tasks.filter((task) => !task.completedAt);
  const list: Reminder[] = [];

  for (const task of open) {
    if (!task.remindAt) continue;
    // A stop from an earlier day came along to today, so its reminder does too.
    const day = task.dueDate < today ? today : task.dueDate;
    const goal = goals.find((item) => item.id === task.goalId);
    list.push({
      id: `stop-${task.id}`,
      at: momentOf(day, task.remindAt),
      title: task.title,
      body: reminderBody(goal, goal && hereOn(milestones, goal.id), t, styleName),
    });
  }

  for (let i = 0; i < DAYS_AHEAD; i++) {
    const day = addDays(today, i);
    const { left } = planToday(open, day); // what the Today screen would show on that day
    if (morning) {
      list.push({
        id: `morning-${day}`,
        at: momentOf(day, morning),
        title: t.morningTitle,
        body: left.length > 0 ? t.morningBody(left.length, left[0].title) : t.morningEmpty,
      });
    }
    if (evening && left.length > 0) {
      list.push({
        id: `evening-${day}`,
        at: momentOf(day, evening),
        title: t.eveningTitle,
        body: t.eveningBody(left.length),
      });
    }
  }

  return list
    .filter((reminder) => reminder.at > now)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, MOST_REMINDERS);
}

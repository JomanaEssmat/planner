// Writes the message for the chat button. It is only text: you read it first,
// then paste it into the chat app you use. The app itself sends nothing.

import type { Goal, Habit, HabitDay, Milestone, Task } from '../db/queries.ts';
import type { Strings } from '../i18n/strings.ts';
import { habitWeek } from './habits.ts';
import { planToday } from './today.ts';

type Saved = { goals: Goal[]; tasks: Task[]; milestones: Milestone[]; habits: Habit[]; habitDays: HabitDay[] };
type Words = { t: Strings; dayName: (key: string) => string };

// Long lists make a chat lose the point, so only the nearest stops go in.
export const MOST_STOPS = 8;

export function helpMessage(saved: Saved, ask: string, today: string, week: string[], { t, dayName }: Words): string {
  const { goals, tasks, milestones, habits, habitDays } = saved;
  const { left, later } = planToday(tasks, today);

  const goalLines = goals.map((goal) => {
    const all = milestones.filter((stop) => stop.goalId === goal.id);
    const now = all.find((stop) => !stop.completedAt);
    return [
      goal.title,
      goal.why && t.help.why(goal.why),
      all.length > 0 && t.bigProgress(all.length - all.filter((stop) => !stop.completedAt).length, all.length),
      now && t.help.now(now.title),
      goal.pausedUntil && goal.pausedUntil > today && t.pausedUntil(dayName(goal.pausedUntil)),
    ]
      .filter(Boolean)
      .join(t.comma);
  });

  const stopLine = (task: Task, day?: string) => {
    const goal = goals.find((item) => item.id === task.goalId);
    const more = [goal?.title, day].filter(Boolean).join(t.comma);
    return more ? `${task.title} (${more})` : task.title;
  };

  const habitLines = habits.map((habit) => {
    const days = habitWeek(habit, week, habitDays);
    return `${habit.title} (${t.weekCount(days.filter((day) => day.done).length, days.length)})`;
  });

  const list = (title: string, lines: string[]) =>
    lines.length > 0 ? [`${title}\n${lines.map((line) => `- ${line}`).join('\n')}`] : [];

  return [
    ask,
    ...list(t.help.goals, goalLines),
    ...list(t.help.today, left.slice(0, MOST_STOPS).map((task) => stopLine(task))),
    ...list(t.help.later, later.slice(0, MOST_STOPS).map((task) => stopLine(task, dayName(task.dueDate)))),
    ...list(t.help.habits, habitLines),
    t.help.end,
  ].join('\n\n');
}

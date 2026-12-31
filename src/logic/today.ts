import type { Task } from '../db/queries.ts';
import { dayKey } from './dates.ts';

export const isDoneOn = (task: Task, day: string) =>
  task.completedAt !== null && dayKey(new Date(task.completedAt)) === day;

// Stops with a time come first, earliest at the top. The others keep their order.
const byTime = (a: Task, b: Task) => (a.remindAt ?? '99').localeCompare(b.remindAt ?? '99');

// Sorts every task into what the Today screen shows.
// A task from an earlier day that isn't done comes along to today. Nothing is "late".
export function planToday(tasks: Task[], today: string) {
  const done = tasks
    .filter((task) => isDoneOn(task, today))
    .sort((a, b) => a.completedAt!.localeCompare(b.completedAt!));
  const left = tasks.filter((task) => !task.completedAt && task.dueDate <= today).sort(byTime);
  const later = tasks.filter((task) => !task.completedAt && task.dueDate > today);
  return { done, left, later };
}

// The letter shown in a line's circle. Arabic words skip the "ال" at the start.
export function badgeLetter(title: string): string {
  const name = title.trim().replace(/^ال(?=\S{2})/, '');
  return (Array.from(name)[0] ?? '?').toUpperCase();
}

// A missed day is a detour, not a failure. These rules find a line that has been waiting,
// and work out the new days for its stops.

import type { Goal, Task } from '../db/queries.ts';
import { addDays, fromKey } from './dates.ts';

export type Move = { id: string; dueDate: string; title?: string };

const DAYS_BEFORE_OFFER = 2; // one missed day is normal, so we don't mention it
export const PAUSE_DAYS = 7;

// The open stops of a line that should have been done by today, oldest first.
export function waitingStops(tasks: Task[], goalId: string, today: string): Task[] {
  return tasks
    .filter((task) => task.goalId === goalId && !task.completedAt && task.dueDate <= today)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

// The line that has been waiting longest, or null when everything moves along fine.
export function lineToDetour(goals: Goal[], tasks: Task[], today: string): { goal: Goal; days: number } | null {
  let found: { goal: Goal; days: number } | null = null;
  for (const goal of goals) {
    const oldest = waitingStops(tasks, goal.id, today)[0];
    if (!oldest) continue;
    const days = daysBetween(oldest.dueDate, today);
    if (days >= DAYS_BEFORE_OFFER && (!found || days > found.days)) found = { goal, days };
  }
  return found;
}

export function daysBetween(from: string, to: string): number {
  return Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / 86_400_000);
}

// "More time": one stop a day, starting tomorrow.
export function oneADay(waiting: Task[], today: string): Move[] {
  return waiting.map((task, i) => ({ id: task.id, dueDate: addDays(today, i + 1) }));
}

// "Smaller step": the first stop gets an easier name, and the others follow one a day.
export function smallerStep(waiting: Task[], today: string, title: string): Move[] {
  return oneADay(waiting, today).map((move, i) => (i === 0 ? { ...move, title } : move));
}

// "Pause": nothing on this line until that day.
export function pauseUntil(tasks: Task[], goalId: string, until: string): Move[] {
  return tasks
    .filter((task) => task.goalId === goalId && !task.completedAt && task.dueDate < until)
    .map((task) => ({ id: task.id, dueDate: until }));
}

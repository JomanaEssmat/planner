// Looking back on a week: which days it has, what happened in it, and when to offer it.

import type { Goal, Habit, HabitDay, Milestone, Review, Task } from '../db/queries.ts';
import { addDays, dayKey, fromKey } from './dates.ts';
import { habitWeek } from './habits.ts';

// The 7 days of the week that a day is in. firstWeekday: 0 is Sunday, 6 is Saturday.
export function weekOf(day: string, firstWeekday: number): string[] {
  const start = addDays(day, -((fromKey(day).getDay() - firstWeekday + 7) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

type Saved = { tasks: Task[]; milestones: Milestone[]; goals: Goal[]; habits: Habit[]; habitDays: HabitDay[] };

export function weekSummary({ tasks, milestones, goals, habits, habitDays }: Saved, week: string[]) {
  const inWeek = (item: { completedAt: string | null }) =>
    item.completedAt !== null && week.includes(dayKey(new Date(item.completedAt)));
  const stops = tasks.filter(inWeek);
  const bigStops = milestones.filter(inWeek);
  const loops = habits.flatMap((habit) => habitWeek(habit, week, habitDays));
  const lines = goals
    .map((goal) => ({ goal, stops: [...stops, ...bigStops].filter((item) => item.goalId === goal.id).length }))
    .filter((line) => line.stops > 0)
    .sort((a, b) => b.stops - a.stops);
  return {
    stops: stops.length,
    bigStops,
    habitsDone: loops.filter((day) => day.done).length,
    habitsAll: loops.length,
    lines,
  };
}

// The review is offered on the last day of a week and the first two days of the next one.
// Returns the first day of the week to look back on, or null.
export function weekToReview(saved: Saved, reviews: Review[], today: string, firstWeekday: number): string | null {
  const now = weekOf(today, firstWeekday);
  const place = now.indexOf(today);
  const week = place === 6 ? now : place <= 1 ? weekOf(addDays(now[0], -1), firstWeekday) : null;
  if (!week || reviews.some((review) => review.weekStart === week[0])) return null;
  const { stops, bigStops, habitsDone } = weekSummary(saved, week);
  return stops + bigStops.length + habitsDone > 0 ? week[0] : null;
}

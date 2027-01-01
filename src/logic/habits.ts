// Habits come round again, like a loop line. A missed day is never counted against you:
// the app only shows how many of this week's days are done.

import type { Goal, Habit, HabitDay } from '../db/queries.ts';
import { dayKey, fromKey } from './dates.ts';

export const EVERY_DAY = '0123456';

const isPlanned = (habit: Habit, day: string) => habit.weekdays.includes(String(fromKey(day).getDay()));

export const isHabitDone = (days: HabitDay[], habitId: string, day: string) =>
  days.some((item) => item.habitId === habitId && item.day === day);

// The habits for one day. A habit starts on the day it was made, and rests when its line is paused.
export function habitsOn(habits: Habit[], goals: Goal[], day: string): Habit[] {
  return habits.filter((habit) => {
    const goal = goals.find((item) => item.id === habit.goalId);
    return isPlanned(habit, day) && day >= dayKey(new Date(habit.createdAt)) && !(goal?.pausedUntil && goal.pausedUntil > day);
  });
}

// The days of a week that belong to a habit. Days before it was made don't count.
export function habitWeek(habit: Habit, week: string[], days: HabitDay[]) {
  const start = dayKey(new Date(habit.createdAt));
  return week
    .map((day) => ({ day, done: isHabitDone(days, habit.id, day) }))
    .filter(({ day, done }) => done || (isPlanned(habit, day) && day >= start));
}

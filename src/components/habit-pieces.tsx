import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import type { Habit } from '@/db/queries';
import { lighter } from '@/logic/colors';
import { fromKey } from '@/logic/dates';
import { EVERY_DAY, habitWeek, isHabitDone } from '@/logic/habits';
import { weekOf } from '@/logic/week';
import { useApp } from '@/state/app-data';
import { AppText } from './app-text';

function useHabit(habit: Habit, day: string) {
  const { goals, habitDays, firstWeekday, colorOf, look } = useApp();
  const goal = goals.find((item) => item.id === habit.goalId);
  return {
    week: habitWeek(habit, weekOf(day, firstWeekday), habitDays),
    color: goal ? colorOf(goal) : look.accent,
    done: isHabitDone(habitDays, habit.id, day),
  };
}

const edit = (habit: Habit) => router.push({ pathname: '/habit', params: { id: habit.id } });

// A habit on one day: tap the circle to mark it, tap the words to edit it.
// A day that hasn't come yet can't be marked.
export function HabitCheck({ habit, day: wanted }: { habit: Habit; day?: string }) {
  const { look, on, t, today, firstWeekday, setHabitDay } = useApp();
  const day = wanted ?? today;
  const { week, color, done } = useHabit(habit, day);
  const count = [week.filter((item) => item.done).length, week.length] as const;
  const isThisWeek = weekOf(today, firstWeekday).includes(day);

  function toggle() {
    if (!done && Platform.OS !== 'web') Haptics.selectionAsync();
    setHabitDay(habit.id, day, !done);
  }

  return (
    <View style={styles.row}>
      <Pressable
        onPress={toggle}
        disabled={day > today}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done, disabled: day > today }}
        accessibilityLabel={done ? t.markNotDoneLabel(habit.title) : t.markDoneLabel(habit.title)}
        style={[
          styles.check,
          { borderColor: done ? color : lighter(color, 0.4), backgroundColor: done ? color : '#FFFFFF' },
          day > today && styles.notYet,
        ]}
      >
        {done ? <Check size={20} strokeWidth={3.2} color={on(color)} /> : null}
      </Pressable>
      <Pressable
        onPress={() => edit(habit)}
        accessibilityRole="button"
        accessibilityHint={t.editHabit}
        style={styles.words}
      >
        <AppText weight="medium">{habit.title}</AppText>
        <AppText size="small" color={look.mute}>
          {isThisWeek ? t.weekCount(...count) : t.countOf(...count)}
        </AppText>
      </Pressable>
    </View>
  );
}

const SIZE = 48;

// A habit on the Plan: its week drawn as a loop line, with one stop for each day.
export function HabitRow({ habit }: { habit: Habit }) {
  const { look, t, today, firstWeekday, timeName } = useApp();
  const { week, color } = useHabit(habit, today);
  const order = Array.from({ length: 7 }, (_, i) => (firstWeekday + i) % 7);
  const days =
    habit.weekdays.length === EVERY_DAY.length
      ? t.everyDay
      : order.filter((day) => habit.weekdays.includes(String(day))).map((day) => t.weekdays[day]).join(t.comma);

  return (
    <Pressable onPress={() => edit(habit)} accessibilityRole="button" accessibilityHint={t.editHabit} style={styles.row}>
      <Svg width={SIZE} height={SIZE}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={18} stroke={lighter(color, 0.5)} strokeWidth={7} fill="none" />
        {week.map(({ day, done }) => {
          const turn = (((fromKey(day).getDay() - firstWeekday + 7) % 7) / 7) * 2 * Math.PI;
          return (
            <Circle
              key={day}
              cx={SIZE / 2 + 18 * Math.sin(turn)}
              cy={SIZE / 2 - 18 * Math.cos(turn)}
              r={4.6}
              fill={done ? look.ink : '#FFFFFF'}
              stroke={look.ink}
              strokeWidth={2.2}
            />
          );
        })}
      </Svg>
      <View style={styles.words}>
        <AppText weight="bold">{habit.title}</AppText>
        <AppText size="small" color={look.mute}>
          {days}
        </AppText>
        {habit.remindAt ? (
          <AppText size="small" color={look.mute}>
            {timeName(habit.remindAt)}
          </AppText>
        ) : null}
      </View>
      <AppText size="small" weight="medium">
        {t.countOf(week.filter((day) => day.done).length, week.length)}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 8 },
  check: { width: 36, height: 36, borderRadius: 18, borderWidth: 6, alignItems: 'center', justifyContent: 'center' },
  notYet: { opacity: 0.4 },
  words: { flex: 1, justifyContent: 'center', minHeight: 48 },
});

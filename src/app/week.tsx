import { router, useLocalSearchParams } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button, Card, Chip, Section } from '@/components/controls';
import { HabitCheck } from '@/components/habit-pieces';
import { Screen } from '@/components/screen';
import { StopRow } from '@/components/stop-row';
import { WeekStrip } from '@/components/week-strip';
import type { Task } from '@/db/queries';
import { addDays, fromKey } from '@/logic/dates';
import { habitsOn } from '@/logic/habits';
import { stopsOn } from '@/logic/today';
import { weekOf } from '@/logic/week';
import { useApp } from '@/state/app-data';

// The whole week side by side. Tap a day to see what is on it.
export default function WeekScreen() {
  const opened = useLocalSearchParams<{ day?: string }>().day;
  const { tasks, habits, goals, today, firstWeekday, look, rtl, t, goalOf, dayName, timeName } = useApp();
  const [day, setDay] = useState(opened ?? today);

  const week = weekOf(day, firstWeekday);
  const stops = stopsOn(tasks, day, today);
  const loops = habitsOn(habits, goals, day);
  const shortDay = (key: string) => t.shortDate(fromKey(key).getDate(), t.months[fromKey(key).getMonth()]);
  const Back = rtl ? ChevronRight : ChevronLeft;
  const Forward = rtl ? ChevronLeft : ChevronRight;

  function details(task: Task) {
    const goal = goalOf(task);
    const list = [];
    if (task.completedAt) list.push(t.done);
    else if (task.dueDate < today) list.push(t.from(dayName(task.dueDate)));
    if (task.remindAt && !task.completedAt) list.push(timeName(task.remindAt));
    if (goal) list.push(goal.title);
    return list;
  }

  return (
    <Screen title={dayName(day)} subtitle={stops.length > 0 ? t.stopsCount(stops.length) : undefined} back>
      <Card>
        <View style={styles.row}>
          <Pressable
            onPress={() => setDay(addDays(day, -7))}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t.previousWeek}
          >
            <Back size={24} color={look.ink} />
          </Pressable>
          <AppText weight="bold" center style={styles.fill}>
            {t.weekRange(shortDay(week[0]), shortDay(week[6]))}
          </AppText>
          <Pressable
            onPress={() => setDay(addDays(day, 7))}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t.nextWeek}
          >
            <Forward size={24} color={look.ink} />
          </Pressable>
        </View>
        <WeekStrip week={week} picked={day} onPick={setDay} />
        {week.includes(today) ? null : (
          <View style={styles.middle}>
            <Chip label={t.backToToday} selected={false} onPress={() => setDay(today)} />
          </View>
        )}
      </Card>

      {stops.length > 0 ? (
        <View>
          {stops.map((task) => (
            <StopRow key={task.id} task={task} details={details(task)} />
          ))}
        </View>
      ) : (
        <AppText color={look.mute}>{t.dayEmpty}</AppText>
      )}
      {day >= today ? (
        <Button label={t.addStop} onPress={() => router.push({ pathname: '/task', params: { day } })} />
      ) : null}

      {loops.length > 0 ? (
        <Section title={t.habits}>
          <View>
            {loops.map((habit) => (
              <HabitCheck key={habit.id} habit={habit} day={day} />
            ))}
          </View>
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  middle: { alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
});

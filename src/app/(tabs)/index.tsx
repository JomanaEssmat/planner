import * as Haptics from 'expo-haptics';
import { Redirect, router } from 'expo-router';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button, Card, EmptyState, Section } from '@/components/controls';
import { HabitCheck } from '@/components/habit-pieces';
import { LineMap } from '@/components/line-map';
import { NextStop } from '@/components/next-stop';
import { Screen } from '@/components/screen';
import { StopRow } from '@/components/stop-row';
import { WeekStrip } from '@/components/week-strip';
import type { Task } from '@/db/queries';
import { fromKey } from '@/logic/dates';
import { lineToDetour } from '@/logic/detour';
import { habitsOn } from '@/logic/habits';
import { planToday } from '@/logic/today';
import { weekOf, weekToReview } from '@/logic/week';
import { useApp } from '@/state/app-data';

export default function TodayScreen() {
  const app = useApp();
  const { tasks, goals, today, look, t, dayName, timeName, setTaskDone, moveToTomorrow } = app;
  const { done, left, later } = planToday(tasks, today);
  const next = left[0];
  const detour = lineToDetour(goals, tasks, today);
  const habits = habitsOn(app.habits, goals, today);
  const week = weekToReview(app, app.reviews, today, app.firstWeekday);

  if (app.isNew) return <Redirect href="/welcome" />;

  function toggle(task: Task) {
    const finished = task.completedAt === null;
    if (finished && Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setTaskDone(task.id, finished);
  }

  const date = fromKey(today);
  const title = left.length > 0 ? t.stopsLeft(left.length) : done.length > 0 ? t.allDone : t.emptyDay;

  return (
    <Screen
      title={title}
      subtitle={t.date(t.weekdays[date.getDay()], date.getDate(), t.months[date.getMonth()])}
      action={
        <Pressable
          onPress={() => router.push('/chat')}
          accessibilityRole="button"
          accessibilityLabel={t.help.title}
          style={({ pressed }) => [styles.chat, { borderColor: look.border, opacity: pressed ? 0.7 : 1 }]}
        >
          <MessageCircle size={22} color={look.ink} />
        </Pressable>
      }
    >
      {tasks.length > 0 ? (
        <WeekStrip
          week={weekOf(today, app.firstWeekday)}
          onPick={(day) => router.push({ pathname: '/week', params: { day } })}
        />
      ) : null}

      {next ? (
        <NextStop task={next} onDone={() => toggle(next)} onTomorrow={() => moveToTomorrow(next.id)} />
      ) : done.length > 0 ? (
        <Card>
          <View>
            <AppText weight="bold">{t.arrivedTitle}</AppText>
            <AppText size="small" color={look.mute}>
              {t.arrivedText}
            </AppText>
          </View>
        </Card>
      ) : tasks.length === 0 ? (
        <EmptyState title={t.emptyTitle} text={t.emptyText}>
          <Button label={t.addFirst} onPress={() => router.push('/task')} />
        </EmptyState>
      ) : (
        <Card>
          <AppText color={look.mute}>{t.freeText}</AppText>
          <Button small label={t.addStop} onPress={() => router.push('/task')} />
        </Card>
      )}

      {detour ? (
        <Card>
          <AppText>{t.detourCard(detour.goal.title, detour.days)}</AppText>
          <View style={styles.start}>
            <Button
              small
              label={t.takeDetour}
              color={look.ink}
              onPress={() => router.push({ pathname: '/detour', params: { id: detour.goal.id } })}
            />
          </View>
        </Card>
      ) : null}

      {week ? (
        <Card>
          <AppText>{t.weekCard}</AppText>
          <View style={styles.start}>
            <Button
              small
              label={t.weekReview}
              color={look.ink}
              onPress={() => router.push({ pathname: '/review', params: { week } })}
            />
          </View>
        </Card>
      ) : null}

      {habits.length > 0 ? (
        <Section title={t.habits}>
          <View>
            {habits.map((habit) => (
              <HabitCheck key={habit.id} habit={habit} />
            ))}
          </View>
        </Section>
      ) : null}

      {done.length + left.length > 0 ? (
        <Section title={t.yourLines}>
          <LineMap tasks={[...done, ...left]} onToggle={toggle} />
        </Section>
      ) : null}

      {later.length > 0 ? (
        <Section title={t.comingUp}>
          {later.map((task) => (
            <StopRow
              key={task.id}
              task={task}
              details={task.remindAt ? [dayName(task.dueDate), timeName(task.remindAt)] : [dayName(task.dueDate)]}
            />
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  start: { alignItems: 'flex-start' },
  chat: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

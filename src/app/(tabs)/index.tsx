import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Badge, Button, Card, EmptyState, Section } from '@/components/controls';
import { LineMap } from '@/components/line-map';
import { NextStop } from '@/components/next-stop';
import { Screen } from '@/components/screen';
import type { Task } from '@/db/queries';
import { fromKey } from '@/logic/dates';
import { lineToDetour } from '@/logic/detour';
import { planToday } from '@/logic/today';
import { joinParts } from '@/logic/writing';
import { useApp } from '@/state/app-data';

export default function TodayScreen() {
  const { tasks, goals, today, look, t, goalOf, rtl, dayName, timeName, setTaskDone, moveToTomorrow } = useApp();
  const { done, left, later } = planToday(tasks, today);
  const next = left[0];
  const detour = lineToDetour(goals, tasks, today);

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
    <Screen title={title} subtitle={t.date(t.weekdays[date.getDay()], date.getDate(), t.months[date.getMonth()])}>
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

      {done.length + left.length > 0 ? (
        <Section title={t.yourLines}>
          <LineMap tasks={[...done, ...left]} onToggle={toggle} />
        </Section>
      ) : null}

      {later.length > 0 ? (
        <Section title={t.comingUp}>
          {later.map((task) => (
            <Pressable
              key={task.id}
              onPress={() => router.push({ pathname: '/task', params: { id: task.id } })}
              accessibilityRole="button"
              accessibilityHint={t.editStop}
              style={styles.later}
            >
              <Badge goal={goalOf(task)} />
              <View style={styles.fill}>
                <AppText weight="medium">{task.title}</AppText>
                <AppText size="small" color={look.mute} joined>
                  {joinParts(
                    task.remindAt ? [dayName(task.dueDate), timeName(task.remindAt)] : [dayName(task.dueDate)],
                    rtl ? 'rtl' : 'ltr'
                  )}
                </AppText>
              </View>
            </Pressable>
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  start: { alignItems: 'flex-start' },
  later: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56 },
});

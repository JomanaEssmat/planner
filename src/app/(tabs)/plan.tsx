import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Plus from 'lucide-react-native/icons/plus';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CityMap } from '@/components/city-map';
import { Badge, Button, Card, Chip, EmptyState, Section } from '@/components/controls';
import { HabitRow } from '@/components/habit-pieces';
import { Screen } from '@/components/screen';
import type { Goal } from '@/db/queries';
import { useApp } from '@/state/app-data';

export default function PlanScreen() {
  const { goals, tasks, habits, today, look, rtl, t, dayName, bigStopsOf, hereOf } = useApp();
  const Forward = rtl ? ChevronLeft : ChevronRight;

  function detail(goal: Goal) {
    if (goal.pausedUntil && goal.pausedUntil > today) return t.pausedUntil(dayName(goal.pausedUntil));
    const here = hereOf(goal.id);
    if (here) return t.nowAt(here.title);
    if (bigStopsOf(goal.id).length > 0) return t.finished;
    const stops = tasks.filter((task) => task.goalId === goal.id);
    return t.lineProgress(stops.filter((task) => task.completedAt).length, stops.length);
  }

  return (
    <Screen title={t.yourMap} subtitle={t.linesCount(goals.length)}>
      {goals.length === 0 ? (
        <EmptyState title={t.planEmptyTitle} text={t.planEmptyText} />
      ) : (
        <>
          <Card>
            <CityMap />
          </Card>
          <View>
            {goals.map((goal, i) => {
              const stops = bigStopsOf(goal.id);
              return (
                <Pressable
                  key={goal.id}
                  onPress={() => router.push({ pathname: '/goal', params: { id: goal.id } })}
                  accessibilityRole="button"
                  style={[styles.row, i > 0 && { borderTopWidth: 1, borderTopColor: look.border }]}
                >
                  <Badge goal={goal} size={36} />
                  <View style={styles.fill}>
                    <AppText weight="bold">{goal.title}</AppText>
                    <AppText size="small" color={look.mute}>
                      {detail(goal)}
                    </AppText>
                  </View>
                  {stops.length > 0 ? (
                    <AppText size="small" weight="medium">
                      {t.countOf(stops.filter((stop) => stop.completedAt).length, stops.length)}
                    </AppText>
                  ) : null}
                  <Forward size={20} color={look.mute} />
                </Pressable>
              );
            })}
          </View>
        </>
      )}
      <View style={styles.buttons}>
        <Button label={t.templates} onPress={() => router.push('/templates')} />
        <Button label={t.addLine} color="#FFFFFF" onPress={() => router.push('/line')} />
      </View>
      <Section title={t.habits}>
        {habits.length === 0 ? <AppText color={look.mute}>{t.habitsHint}</AppText> : null}
        <View>
          {habits.map((habit) => (
            <HabitRow key={habit.id} habit={habit} />
          ))}
        </View>
        <View style={styles.start}>
          <Chip
            label={t.addHabit}
            selected={false}
            onPress={() => router.push('/habit')}
            start={<Plus size={17} color={look.ink} />}
          />
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  start: { alignItems: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 72, paddingVertical: 12 },
  buttons: { gap: 10 },
});

import { router, useLocalSearchParams } from 'expo-router';
import Minus from 'lucide-react-native/icons/minus';
import Pencil from 'lucide-react-native/icons/pencil';
import Plus from 'lucide-react-native/icons/plus';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Badge, Button, Card, Chip, Section } from '@/components/controls';
import { GoalMap } from '@/components/goal-map';
import { Screen } from '@/components/screen';
import { lighter } from '@/logic/colors';
import { waitingStops } from '@/logic/detour';
import { joinParts } from '@/logic/writing';
import { useApp } from '@/state/app-data';

// One goal: its map, where you are now, and what comes next.
export default function GoalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const { goals, tasks, today, look, rtl, t, dayName, timeName, bigStopsOf, hereOf } = app;
  const goal = goals.find((item) => item.id === id);
  if (!goal) return <Screen title="" back>{null}</Screen>;

  const stops = bigStopsOf(goal.id);
  const reached = stops.filter((stop) => stop.completedAt).length;
  const here = hereOf(goal.id);
  const next = tasks.filter((task) => task.goalId === goal.id && !task.completedAt);
  const paused = goal.pausedUntil !== null && goal.pausedUntil > today ? goal.pausedUntil : null;
  const canDetour = !paused && waitingStops(tasks, goal.id, today).length > 0;

  async function arrive() {
    await app.setBigStopDone(here!.id, true);
    router.push({ pathname: '/arrived', params: { id: here!.id } });
  }

  // After a pause, the stops that were pushed back come to today.
  function resume() {
    const pushed = next.filter((task) => task.dueDate === paused);
    app.takeDetour(goal!.id, pushed.map((task) => ({ id: task.id, dueDate: today })), null);
  }

  const edit = (
    <Pressable
      onPress={() => router.push({ pathname: '/line', params: { id: goal.id } })}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel={t.editLine}
    >
      <Pencil size={23} color={look.ink} />
    </Pressable>
  );

  return (
    <Screen
      title={goal.title}
      subtitle={stops.length > 0 ? t.bigProgress(reached, stops.length) : undefined}
      back
      action={edit}
    >
      {goal.why ? (
        <View style={styles.row}>
          <Badge goal={goal} size={32} />
          <AppText style={styles.fill}>{goal.why}</AppText>
        </View>
      ) : null}

      {paused ? (
        <Card>
          <AppText weight="medium">{t.pausedUntil(dayName(paused))}</AppText>
          <Button small label={t.resume} color={look.ink} onPress={resume} />
        </Card>
      ) : null}

      {here ? (
        <View style={[styles.here, { backgroundColor: look.ink }]}>
          <AppText size="small" color="#FFFFFF">
            {t.youAreHere}
          </AppText>
          <AppText size="heading" weight="bold" color="#FFFFFF">
            {here.title}
          </AppText>
          <View style={[styles.row, styles.wrap]}>
            {here.target ? (
              <View style={[styles.counter, { backgroundColor: lighter(look.ink, 0.2) }]}>
                <Pressable
                  onPress={() => app.setProgress(here.id, Math.max(0, here.progress - 1))}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t.takeOne}
                  style={styles.step}
                >
                  <Minus size={20} color="#FFFFFF" />
                </Pressable>
                <AppText weight="bold" color="#FFFFFF">
                  {t.countOf(here.progress, here.target)}
                </AppText>
                <Pressable
                  onPress={() => app.setProgress(here.id, here.progress + 1)}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t.addOne}
                  style={styles.step}
                >
                  <Plus size={20} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : null}
            <Button small label={t.iArrived} color="#FFFFFF" onPress={arrive} />
          </View>
        </View>
      ) : null}

      <Section title={t.bigStops}>
        {stops.length > 0 ? (
          <GoalMap
            goal={goal}
            stops={stops}
            onPress={(stop) => router.push({ pathname: stop.completedAt ? '/arrived' : '/big-stop', params: { id: stop.id } })}
          />
        ) : (
          <AppText color={look.mute}>{t.noBigStops}</AppText>
        )}
        <View style={styles.start}>
          <Chip
            label={t.addBigStop}
            selected={false}
            onPress={() => router.push({ pathname: '/big-stop', params: { line: goal.id } })}
            start={<Plus size={17} color={look.ink} />}
          />
        </View>
      </Section>

      <Section title={t.smallStops}>
        {next.length === 0 ? <AppText color={look.mute}>{t.noSmallStops}</AppText> : null}
        {next.map((task) => {
          const parts = [task.dueDate < today ? t.from(dayName(task.dueDate)) : dayName(task.dueDate)];
          if (task.remindAt) parts.push(timeName(task.remindAt));
          return (
            <Pressable
              key={task.id}
              onPress={() => router.push({ pathname: '/task', params: { id: task.id } })}
              accessibilityRole="button"
              accessibilityHint={t.editStop}
              style={[styles.next, { borderBottomColor: look.border }]}
            >
              <AppText weight="medium">{task.title}</AppText>
              <AppText size="small" color={look.mute} joined>
                {joinParts(parts, rtl ? 'rtl' : 'ltr')}
              </AppText>
            </Pressable>
          );
        })}
        <View style={[styles.row, styles.wrap]}>
          <Chip
            label={t.addStop}
            selected={false}
            onPress={() => router.push({ pathname: '/task', params: { line: goal.id } })}
            start={<Plus size={17} color={look.ink} />}
          />
          {canDetour ? (
            <Chip
              label={t.takeDetour}
              selected={false}
              onPress={() => router.push({ pathname: '/detour', params: { id: goal.id } })}
            />
          ) : null}
        </View>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexWrap: 'wrap' },
  start: { alignItems: 'flex-start' },
  here: { borderRadius: 26, padding: 18, gap: 10 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 22, paddingHorizontal: 6, minHeight: 44 },
  step: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  next: { minHeight: 60, justifyContent: 'center', paddingVertical: 10, borderBottomWidth: 1 },
});

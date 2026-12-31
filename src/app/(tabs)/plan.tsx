import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Badge, Button, Card, EmptyState } from '@/components/controls';
import { Screen } from '@/components/screen';
import { useApp } from '@/state/app-data';

const MOST_DOTS = 10;

export default function PlanScreen() {
  const { goals, tasks, look, rtl, t, colorOf } = useApp();
  const Forward = rtl ? ChevronLeft : ChevronRight;

  return (
    <Screen title={t.yourMap} subtitle={t.linesCount(goals.length)}>
      {goals.length === 0 ? (
        <EmptyState title={t.planEmptyTitle} text={t.planEmptyText} />
      ) : (
        goals.map((goal) => {
          const stops = tasks.filter((task) => task.goalId === goal.id);
          const reached = stops.filter((task) => task.completedAt).length;
          // With many stops, the dots show the share that is done.
          const dots = Math.min(stops.length, MOST_DOTS);
          const filled = stops.length === 0 ? 0 : Math.floor((reached / stops.length) * dots);
          return (
            <Pressable
              key={goal.id}
              onPress={() => router.push({ pathname: '/line', params: { id: goal.id } })}
              accessibilityRole="button"
              accessibilityHint={t.editLine}
            >
              <Card>
                <View style={styles.row}>
                  <Badge goal={goal} size={36} />
                  <View style={styles.fill}>
                    <AppText weight="bold">{goal.title}</AppText>
                    <AppText size="small" color={look.mute}>
                      {t.lineProgress(reached, stops.length)}
                    </AppText>
                  </View>
                  <Forward size={20} color={look.mute} />
                </View>
                {dots > 0 ? (
                  <View style={[styles.row, styles.track]}>
                    <View style={[styles.trackLine, { backgroundColor: colorOf(goal) }]} />
                    {Array.from({ length: dots }, (_, i) => (
                      <View
                        key={i}
                        style={[styles.stop, { borderColor: look.ink, backgroundColor: i < filled ? look.ink : '#FFFFFF' }]}
                      />
                    ))}
                  </View>
                ) : null}
              </Card>
            </Pressable>
          );
        })
      )}
      <Button label={t.addLine} onPress={() => router.push('/line')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { justifyContent: 'space-evenly', gap: 0 },
  trackLine: { position: 'absolute', start: 0, end: 0, height: 8, borderRadius: 4 },
  stop: { width: 18, height: 18, borderRadius: 9, borderWidth: 3.5 },
});

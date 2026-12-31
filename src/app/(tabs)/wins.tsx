import { router } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { EmptyState } from '@/components/controls';
import { Screen } from '@/components/screen';
import { dayKey } from '@/logic/dates';
import { joinParts } from '@/logic/writing';
import { useApp } from '@/state/app-data';

export default function WinsScreen() {
  const { tasks, look, t, rtl, on, goalOf, colorOf, dayName } = useApp();
  const wins = tasks
    .filter((task) => task.completedAt)
    .sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));

  return (
    <Screen title={t.winsTitle} subtitle={wins.length > 0 ? t.winsCount(wins.length) : undefined}>
      {wins.length === 0 ? (
        <EmptyState title={t.winsEmptyTitle} text={t.winsEmptyText} />
      ) : (
        <View>
          {wins.map((task, i) => {
            const goal = goalOf(task);
            const color = colorOf(goal);
            const day = dayName(dayKey(new Date(task.completedAt!)));
            return (
              <Pressable
                key={task.id}
                onPress={() => router.push({ pathname: '/task', params: { id: task.id } })}
                accessibilityRole="button"
                accessibilityHint={t.editStop}
                style={styles.row}
              >
                {i < wins.length - 1 ? <View style={[styles.line, { backgroundColor: color }]} /> : null}
                <View style={[styles.dot, { backgroundColor: color, borderColor: look.ink }]}>
                  <Check size={16} strokeWidth={3.2} color={on(color)} />
                </View>
                <View style={styles.words}>
                  <AppText weight="medium">{task.title}</AppText>
                  <AppText size="small" color={look.mute} joined>
                    {joinParts(goal ? [goal.title, day] : [day], rtl ? 'rtl' : 'ltr')}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 16, minHeight: 72 },
  line: { position: 'absolute', start: 12, top: 16, bottom: -16, width: 8 },
  dot: { width: 32, height: 32, borderRadius: 16, borderWidth: 3.5, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, paddingTop: 4, paddingBottom: 14 },
});

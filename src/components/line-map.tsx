import Check from 'lucide-react-native/icons/check';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Goal, Task } from '@/db/queries';
import { useApp } from '@/state/app-data';
import { StopWords, openStop } from './stop-row';

const DOT = 28;

// The metro map on Today: one coloured lane per line, one row per stop.
// Tap a circle to mark the stop done. Tap the words to edit it.
export function LineMap({ tasks, onToggle }: { tasks: Task[]; onToggle: (task: Task) => void }) {
  const { look, goals, goalOf, colorOf, on, t, today, dayName, timeName } = useApp();

  const lanes: (Goal | undefined)[] = goals.filter((goal) => tasks.some((task) => goalOf(task) === goal));
  if (tasks.some((task) => !goalOf(task))) lanes.push(undefined);

  // Lanes sit 20 apart, and closer together when there are many.
  const gap = lanes.length > 1 ? Math.min(20, 80 / (lanes.length - 1)) : 0;
  const width = DOT + gap * (lanes.length - 1);

  function details(task: Task) {
    const parts = [];
    if (task.completedAt) parts.push(t.done);
    else if (task.dueDate < today) parts.push(t.from(dayName(task.dueDate)));
    if (task.remindAt && !task.completedAt) parts.push(timeName(task.remindAt));
    const goal = goalOf(task);
    if (goal) parts.push(goal.title);
    return parts;
  }

  return (
    <View>
      {lanes.map((goal, i) => (
        <View
          key={goal?.id ?? 'none'}
          style={[styles.lane, { start: i * gap + DOT / 2 - 4, backgroundColor: colorOf(goal) }]}
        />
      ))}
      {tasks.map((task, i) => {
        const goal = goalOf(task);
        const color = colorOf(goal);
        const done = task.completedAt !== null;
        return (
          <View key={task.id} style={styles.row}>
            <Pressable
              onPress={() => onToggle(task)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={done ? t.markNotDoneLabel(task.title) : t.markDoneLabel(task.title)}
              hitSlop={{ left: 12, right: 8 }}
              style={[styles.dots, { width }]}
            >
              <View
                style={[
                  styles.dot,
                  { marginStart: lanes.indexOf(goal) * gap },
                  done
                    ? { backgroundColor: color, borderColor: look.background }
                    : { backgroundColor: '#FFFFFF', borderColor: look.ink, borderWidth: 4.5 },
                ]}
              >
                {done ? <Check size={15} strokeWidth={3.4} color={on(color)} /> : null}
              </View>
            </Pressable>
            <Pressable
              onPress={() => openStop(task)}
              accessibilityRole="button"
              accessibilityHint={t.editStop}
              style={[styles.words, i < tasks.length - 1 && { borderBottomWidth: 1, borderBottomColor: look.border }]}
            >
              <StopWords task={task} details={details(task)} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lane: { position: 'absolute', top: 0, bottom: 0, width: 8, borderRadius: 4 },
  row: { flexDirection: 'row', gap: 16 },
  dots: { justifyContent: 'center' },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, minHeight: 76, justifyContent: 'center', paddingVertical: 12 },
});

import { Pressable, StyleSheet, View } from 'react-native';

import type { Task } from '@/db/queries';
import { lighter } from '@/logic/colors';
import { joinParts } from '@/logic/writing';
import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Badge, Button } from './controls';
import { openStop } from './stop-row';

// The dark card at the top of Today: the one thing to do next.
export function NextStop({ task, onDone, onTomorrow }: { task: Task; onDone: () => void; onTomorrow: () => void }) {
  const { look, goalOf, t, rtl, timeName } = useApp();
  const goal = goalOf(task);
  const top = [t.nextStop];
  if (task.remindAt) top.push(timeName(task.remindAt));
  if (goal) top.push(goal.title);
  return (
    <View style={[styles.card, { backgroundColor: look.ink }]}>
      <View style={styles.row}>
        {goal ? <Badge goal={goal} /> : null}
        <AppText size="small" color="#FFFFFF" style={styles.fill} joined>
          {joinParts(top, rtl ? 'rtl' : 'ltr')}
        </AppText>
      </View>
      <AppText size="heading" weight="bold" color="#FFFFFF">
        {task.title}
      </AppText>
      {task.notes ? (
        <Pressable onPress={() => openStop(task)} accessibilityRole="button" accessibilityHint={t.editStop}>
          <AppText size="small" color="#FFFFFF" numberOfLines={2}>
            {task.notes}
          </AppText>
        </Pressable>
      ) : null}
      <View style={[styles.row, styles.wrap]}>
        <Button small label={t.markDone} color="#FFFFFF" onPress={onDone} />
        <Button small label={t.toTomorrow} color={lighter(look.ink, 0.2)} onPress={onTomorrow} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 26, padding: 18, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexWrap: 'wrap' },
  fill: { flex: 1 },
});

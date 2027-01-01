import { router } from 'expo-router';
import FileText from 'lucide-react-native/icons/file-text';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Task } from '@/db/queries';
import { joinParts } from '@/logic/writing';
import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Badge } from './controls';

export const openStop = (task: Task) => router.push({ pathname: '/task', params: { id: task.id } });

// The name of a stop, and under it the small details. A little page means it has notes.
export function StopWords({ task, details }: { task: Task; details: string[] }) {
  const { look, rtl, t } = useApp();
  const text = joinParts(details, rtl ? 'rtl' : 'ltr');
  return (
    <>
      <AppText weight="medium" color={task.completedAt ? look.mute : look.ink}>
        {task.title}
      </AppText>
      {text || task.notes ? (
        <View style={styles.details}>
          {text ? (
            <AppText size="small" color={look.mute} style={styles.shrink} joined>
              {text}
            </AppText>
          ) : null}
          {task.notes ? (
            <View accessible accessibilityLabel={t.hasNotes}>
              <FileText size={14} color={look.mute} />
            </View>
          ) : null}
        </View>
      ) : null}
    </>
  );
}

// A stop in a plain list. Tap it to edit it.
export function StopRow({ task, details }: { task: Task; details: string[] }) {
  const { goalOf, t } = useApp();
  return (
    <Pressable onPress={() => openStop(task)} accessibilityRole="button" accessibilityHint={t.editStop} style={styles.row}>
      <Badge goal={goalOf(task)} />
      <View style={styles.fill}>
        <StopWords task={task} details={details} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  details: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56 },
});

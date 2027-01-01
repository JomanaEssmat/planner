import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Direction } from './direction';

const SECONDS = 8;
const TAB_BAR = 60;

// Shows for a few seconds after something is deleted, in case it was a mistake.
export function UndoBar() {
  const { deleted, undoDelete, forgetDeleted, look, t } = useApp();
  const insets = useSafeAreaInsets();
  const message = deleted ? t.deleted(deleted.title) : '';

  useEffect(() => {
    if (!deleted) return;
    AccessibilityInfo.announceForAccessibility(message);
    const timer = setTimeout(forgetDeleted, SECONDS * 1000);
    return () => clearTimeout(timer);
    // Only a new deletion starts the time again, not every redraw.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleted]);

  if (!deleted) return null;
  return (
    <Direction
      style={[styles.bar, { backgroundColor: look.ink, bottom: TAB_BAR + Math.max(insets.bottom, 10) + 12 }]}
    >
      <AppText size="small" color="#FFFFFF" numberOfLines={1} style={styles.fill} joined>
        {message}
      </AppText>
      <Pressable
        onPress={undoDelete}
        accessibilityRole="button"
        style={({ pressed }) => [styles.undo, { opacity: pressed ? 0.8 : 1 }]}
      >
        <AppText size="small" weight="bold" color={look.ink}>
          {t.undo}
        </AppText>
      </Pressable>
    </Direction>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: {
    position: 'absolute',
    start: 16,
    end: 16,
    minHeight: 60,
    borderRadius: 30,
    paddingStart: 20,
    paddingEnd: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  undo: { minHeight: 44, borderRadius: 22, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: '#FFFFFF' },
});

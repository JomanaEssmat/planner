import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Direction } from './direction';

// The frame of the four main screens: background, reading direction, title and scrolling.
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { look } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Direction style={[styles.fill, { backgroundColor: look.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
        <View>
          <AppText size="title" weight="bold" accessibilityRole="header">
            {title}
          </AppText>
          {subtitle ? (
            <AppText size="small" color={look.mute}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {children}
      </ScrollView>
    </Direction>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 20 },
});

import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import X from 'lucide-react-native/icons/x';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Direction } from './direction';

export function closeSheet() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

// The frame of the pages that slide up from the bottom, like "New stop".
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  const { look, t } = useApp();
  const insets = useSafeAreaInsets();
  const top = Platform.OS === 'ios' ? 20 : insets.top + 20;
  return (
    <Direction style={[styles.fill, { backgroundColor: look.background }]}>
      {Platform.OS === 'ios' ? <StatusBar style="light" /> : null}
      <View style={[styles.header, { paddingTop: top }]}>
        <AppText size="heading" weight="bold" accessibilityRole="header" style={styles.fill}>
          {title}
        </AppText>
        <Pressable onPress={closeSheet} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.close}>
          <X size={26} color={look.ink} />
        </Pressable>
      </View>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      >
        {children}
      </ScrollView>
    </Direction>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12, gap: 12 },
  content: { paddingHorizontal: 20, paddingTop: 4, gap: 24 },
});

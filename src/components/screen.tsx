import { router } from 'expo-router';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Direction } from './direction';

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

// The frame of a screen: background, reading direction, title and scrolling.
type ScreenProps = { title: string; subtitle?: string; children: ReactNode; back?: boolean; action?: ReactNode };

// "back" adds a back button, for screens that open on top of the main ones.
// "action" is a small button at the top: beside the back button, or beside the title.
export function Screen({ title, subtitle, children, back, action }: ScreenProps) {
  const { look, rtl, t } = useApp();
  const Back = rtl ? ChevronRight : ChevronLeft;
  const insets = useSafeAreaInsets();
  return (
    <Direction style={[styles.fill, { backgroundColor: look.background }]}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}>
        {back ? (
          <View style={styles.bar}>
            <Pressable onPress={goBack} hitSlop={12} accessibilityRole="button" accessibilityLabel={t.back}>
              <Back size={28} color={look.ink} />
            </Pressable>
            {action}
          </View>
        ) : null}
        <View style={styles.bar}>
          <View style={styles.fill}>
            <AppText size="title" weight="bold" accessibilityRole="header">
              {title}
            </AppText>
            {subtitle ? (
              <AppText size="small" color={look.mute}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
          {back ? null : action}
        </View>
        {children}
      </ScrollView>
    </Direction>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  content: { paddingHorizontal: 20, paddingBottom: 32, gap: 20 },
});

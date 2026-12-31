import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import House from 'lucide-react-native/icons/house';
import Plus from 'lucide-react-native/icons/plus';
import Target from 'lucide-react-native/icons/target';
import Trophy from 'lucide-react-native/icons/trophy';
import User from 'lucide-react-native/icons/user';
import { Fragment } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Direction } from './direction';

const icons = { index: House, plan: Target, wins: Trophy, me: User };

export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  const { look, on, t } = useApp();
  return (
    <Direction
      style={[styles.bar, { borderTopColor: look.border, paddingBottom: Math.max(insets.bottom, 10) }]}
    >
      {state.routes.map((route, i) => {
        const name = route.name as keyof typeof icons;
        const Icon = icons[name];
        const here = state.index === i;
        return (
          <Fragment key={route.key}>
            {i === 2 ? (
              <View style={styles.tab}>
                <Pressable
                  onPress={() => router.push('/task')}
                  accessibilityRole="button"
                  accessibilityLabel={t.addStop}
                  style={({ pressed }) => [styles.plus, { backgroundColor: look.accent, opacity: pressed ? 0.8 : 1 }]}
                >
                  <Plus size={27} color={on(look.accent)} strokeWidth={2.6} />
                </Pressable>
              </View>
            ) : null}
            <Pressable
              onPress={() => navigateToTab(route.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: here }}
              style={styles.tab}
            >
              <Icon size={24} color={here ? look.ink : look.mute} strokeWidth={here ? 2.4 : 1.9} />
              <AppText
                size="tiny"
                weight={here ? 'bold' : 'medium'}
                color={here ? look.ink : look.mute}
                maxFontSizeMultiplier={1.2}
                numberOfLines={1}
              >
                {t.tabs[name]}
              </AppText>
            </Pressable>
          </Fragment>
        );
      })}
    </Direction>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderTopWidth: 1, paddingTop: 8 },
  tab: { flex: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', gap: 3 },
  plus: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
});

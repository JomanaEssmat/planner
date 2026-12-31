import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Screen } from '@/components/screen';
import { SmallLine } from '@/components/small-line';
import { templates } from '@/i18n/templates';
import { useApp } from '@/state/app-data';

// Ready-made goals. Choosing one opens the "new line" page, already filled in.
export default function TemplatesScreen() {
  const { language, look, t } = useApp();
  return (
    <Screen title={t.templates} subtitle={t.templatesText} back>
      <View style={styles.grid}>
        {templates[language].map((route, i) => (
          <Pressable
            key={route.key}
            onPress={() => router.push({ pathname: '/line', params: { template: route.key } })}
            accessibilityRole="button"
            style={[styles.card, { borderColor: look.border }]}
          >
            <SmallLine count={route.stops.length} color={look.lines[route.color]} shape={i} />
            <View>
              <AppText weight="bold">{route.title}</AppText>
              <AppText size="small" color={look.mute}>
                {t.bigStopsCount(route.stops.length)}
              </AppText>
            </View>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { flexGrow: 1, flexBasis: '45%', borderWidth: 1, borderRadius: 22, backgroundColor: '#FFFFFF', padding: 16, gap: 18 },
});

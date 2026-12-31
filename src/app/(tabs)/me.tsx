import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Card, Chip, Section } from '@/components/controls';
import { Screen } from '@/components/screen';
import { useApp } from '@/state/app-data';
import { looks, styleNames } from '@/theme/styles';

export default function MeScreen() {
  const { look, t, language, styleName, setLanguage, setStyle } = useApp();
  return (
    <Screen title={t.meTitle} subtitle={t.meText}>
      <Section title={t.yourStyle}>
        <View style={styles.grid}>
          {styleNames.map((name) => {
            const picked = name === styleName;
            return (
              <Pressable
                key={name}
                onPress={() => setStyle(name)}
                accessibilityRole="button"
                accessibilityState={{ selected: picked }}
                style={[styles.style, { borderColor: picked ? look.ink : look.border, borderWidth: picked ? 3 : 1, margin: picked ? 0 : 2 }]}
              >
                <AppText weight="bold">{t.styles[name]}</AppText>
                <View style={styles.colors}>
                  {looks[name].lines.map((color) => (
                    <View key={color} style={[styles.color, { backgroundColor: color }]} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title={t.language}>
        <View style={styles.row}>
          <Chip label="English" selected={language === 'en'} onPress={() => setLanguage('en')} />
          <Chip label="عربي" selected={language === 'ar'} onPress={() => setLanguage('ar')} />
        </View>
      </Section>

      <Section title={t.yourData}>
        <Card>
          <AppText color={look.mute}>{t.dataText}</AppText>
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  style: { flexGrow: 1, flexBasis: '45%', borderRadius: 20, backgroundColor: '#FFFFFF', padding: 14, gap: 10 },
  colors: { flexDirection: 'row', gap: 6 },
  color: { width: 19, height: 19, borderRadius: 10 },
  row: { flexDirection: 'row', gap: 10 },
});

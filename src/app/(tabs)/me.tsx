import { router } from 'expo-router';
import CalendarCheck from 'lucide-react-native/icons/calendar-check';
import Moon from 'lucide-react-native/icons/moon';
import Sun from 'lucide-react-native/icons/sun';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button, Card, Chip, Section } from '@/components/controls';
import { DataCard } from '@/components/data-card';
import { Logo } from '@/components/logo';
import { NotAllowed, ReminderRow } from '@/components/reminder-controls';
import { Screen } from '@/components/screen';
import { useApp } from '@/state/app-data';
import { looks, styleNames } from '@/theme/styles';

export default function MeScreen() {
  const { look, t, language, styleName, setLanguage, setStyle } = useApp();
  const { morning, evening, weekly, permission, allowReminders, setDaily, testReminder } = useApp();

  const rows = [
    { which: 'morning', daily: morning, label: t.morningPlan, Icon: Sun },
    { which: 'evening', daily: evening, label: t.eveningCheck, Icon: Moon },
    { which: 'weekly', daily: weekly, label: t.weekly, Icon: CalendarCheck },
  ] as const;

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
        <View style={styles.row}>
          <Chip
            label={t.findStyle}
            selected={false}
            onPress={() => router.push({ pathname: '/welcome', params: { again: '1' } })}
          />
        </View>
      </Section>

      <Section title={t.reminders}>
        <Card>
          {rows.map(({ which, daily, label, Icon }) => (
            <ReminderRow
              key={which}
              icon={<Icon size={22} color={look.ink} />}
              label={label}
              time={daily.on ? daily.time : null}
              onTurn={(on) => {
                setDaily(which, { ...daily, on });
                if (on) allowReminders();
              }}
              onTime={(time) => setDaily(which, { on: true, time })}
            />
          ))}
          {morning.on || evening.on || weekly.on ? <NotAllowed /> : null}
          {permission === 'yes' ? (
            <View style={styles.test}>
              <Button small label={t.tryReminder} color={look.ink} onPress={testReminder} />
              <AppText size="small" color={look.mute}>
                {t.tryReminderText}
              </AppText>
            </View>
          ) : null}
        </Card>
      </Section>

      <Section title={t.language}>
        <View style={styles.row}>
          <Chip label="English" selected={language === 'en'} onPress={() => setLanguage('en')} />
          <Chip label="عربي" selected={language === 'ar'} onPress={() => setLanguage('ar')} />
        </View>
      </Section>

      <Section title={t.yourData}>
        <DataCard />
      </Section>

      <View style={styles.app}>
        <Logo size={56} />
        <AppText weight="bold">{t.appName}</AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  style: { flexGrow: 1, flexBasis: '45%', borderRadius: 20, backgroundColor: '#FFFFFF', padding: 14, gap: 10 },
  colors: { flexDirection: 'row', gap: 6 },
  color: { width: 19, height: 19, borderRadius: 10 },
  test: { gap: 8, alignItems: 'flex-start' },
  row: { flexDirection: 'row', gap: 10 },
  app: { alignItems: 'center', gap: 8, paddingVertical: 12 },
});

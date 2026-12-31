import type { ReactNode } from 'react';
import { Linking, StyleSheet, Switch, View } from 'react-native';

import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Button } from './controls';
import { TimePicker } from './time-picker';

type RowProps = {
  icon: ReactNode;
  label: string;
  time: string | null; // null means off
  onTurn: (on: boolean) => void;
  onTime: (time: string) => void;
};

// One line with a name, a time and a switch.
export function ReminderRow({ icon, label, time, onTurn, onTime }: RowProps) {
  const { look, t } = useApp();
  return (
    <View style={styles.row}>
      {icon}
      <AppText weight="medium" style={styles.fill}>
        {label}
      </AppText>
      {time ? <TimePicker value={time} onPick={onTime} label={`${label}, ${t.reminderTime}`} /> : null}
      <Switch
        value={time !== null}
        onValueChange={onTurn}
        trackColor={{ true: look.accent }}
        accessibilityLabel={label}
      />
    </View>
  );
}

// Shown when a reminder is on but the phone doesn't allow the app to send it.
export function NotAllowed() {
  const { look, t, permission, allowReminders } = useApp();
  if (permission === 'yes') return null;

  function allow() {
    // If the question was already refused, only the iPhone's Settings can change it.
    if (permission === 'no') Linking.openSettings();
    else allowReminders();
  }

  return (
    <View style={styles.notAllowed}>
      <AppText size="small" color={look.mute}>
        {t.notAllowed}
      </AppText>
      <Button small label={t.allow} color={look.ink} onPress={allow} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  notAllowed: { gap: 10, alignItems: 'flex-start' },
});

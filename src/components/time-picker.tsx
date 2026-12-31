import DateTimePicker from '@react-native-community/datetimepicker';

import { dayKey, momentOf, timeKey } from '@/logic/dates';
import { useApp } from '@/state/app-data';

export type TimePickerProps = { value: string; onPick: (time: string) => void; label: string };

// Apple's own time picker. Tap the time to open the wheel.
export function TimePicker({ value, onPick, label }: TimePickerProps) {
  const { look } = useApp();
  return (
    <DateTimePicker
      mode="time"
      display="compact"
      themeVariant="light"
      accentColor={look.accent}
      accessibilityLabel={label}
      value={momentOf(dayKey(new Date()), value)}
      onValueChange={(_event, date) => onPick(timeKey(date))}
    />
  );
}

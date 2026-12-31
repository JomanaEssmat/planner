// The browser preview's time picker. The phone uses time-picker.tsx.
import type { TimePickerProps } from './time-picker';

export function TimePicker({ value, onPick, label }: TimePickerProps) {
  return (
    <input
      type="time"
      aria-label={label}
      value={value}
      onChange={(event) => event.target.value && onPick(event.target.value)}
      style={{ font: '500 15px sans-serif', padding: 8, border: 0, borderRadius: 10, background: '#ECEDF3' }}
    />
  );
}

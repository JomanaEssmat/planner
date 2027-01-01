import { Pressable, StyleSheet, View } from 'react-native';

import { fromKey } from '@/logic/dates';
import { stopsOn } from '@/logic/today';
import { useApp } from '@/state/app-data';
import { AppText } from './app-text';

const MOST_DOTS = 3;

// The seven days of a week side by side. Each dot is a stop, in the colour of its line:
// a ring is still to come, and a full dot is done.
export function WeekStrip({ week, picked, onPick }: { week: string[]; picked?: string; onPick: (day: string) => void }) {
  const { tasks, today, look, t, goalOf, colorOf, dayName } = useApp();
  return (
    <View style={styles.row}>
      {week.map((day) => {
        const stops = stopsOn(tasks, day, today);
        const date = fromKey(day);
        const selected = day === picked;
        return (
          <Pressable
            key={day}
            onPress={() => onPick(day)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={stops.length > 0 ? `${dayName(day)}${t.comma}${t.stopsCount(stops.length)}` : dayName(day)}
            style={styles.day}
          >
            <AppText size="tiny" color={look.mute} center maxFontSizeMultiplier={1.3}>
              {t.weekdaysShort[date.getDay()]}
            </AppText>
            <View
              style={[
                styles.circle,
                day === today && { borderColor: look.ink },
                selected && { backgroundColor: look.ink, borderColor: look.ink },
              ]}
            >
              <AppText
                weight={day === today || selected ? 'bold' : 'medium'}
                color={selected ? '#FFFFFF' : day < today ? look.mute : look.ink}
                maxFontSizeMultiplier={1.3}
              >
                {date.getDate()}
              </AppText>
            </View>
            <View style={styles.dots}>
              {stops.slice(0, MOST_DOTS).map((task) => {
                const color = colorOf(goalOf(task));
                return (
                  <View
                    key={task.id}
                    style={[styles.dot, { borderColor: color }, task.completedAt !== null && { backgroundColor: color }]}
                  />
                );
              })}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  day: { flex: 1, alignItems: 'center', gap: 4, minHeight: 76 },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', gap: 3, height: 9 },
  dot: { width: 9, height: 9, borderRadius: 4.5, borderWidth: 2.5 },
});

import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { fromKey, monthGrid } from '@/logic/dates';
import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Card } from './controls';

// A small month calendar. Days before today can't be picked.
export function DayPicker({ value, onPick }: { value: string; onPick: (day: string) => void }) {
  const { look, rtl, t, today, firstWeekday, dayName } = useApp();
  const [shown, setShown] = useState(() => {
    const date = fromKey(value < today ? today : value);
    return { year: date.getFullYear(), month: date.getMonth() };
  });

  function turn(by: number) {
    const date = new Date(shown.year, shown.month + by, 1, 12);
    setShown({ year: date.getFullYear(), month: date.getMonth() });
  }

  const now = fromKey(today);
  const isThisMonth = shown.year === now.getFullYear() && shown.month === now.getMonth();
  const Back = rtl ? ChevronRight : ChevronLeft;
  const Next = rtl ? ChevronLeft : ChevronRight;

  return (
    <Card>
      <View style={styles.row}>
        <Pressable
          onPress={() => turn(-1)}
          disabled={isThisMonth}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t.previousMonth}
          style={{ opacity: isThisMonth ? 0.25 : 1 }}
        >
          <Back size={24} color={look.ink} />
        </Pressable>
        <AppText weight="bold" center style={styles.fill}>
          {`${t.months[shown.month]} ${shown.year}`}
        </AppText>
        <Pressable onPress={() => turn(1)} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.nextMonth}>
          <Next size={24} color={look.ink} />
        </Pressable>
      </View>
      <View>
        <View style={styles.row}>
          {t.weekdaysShort.map((_, i) => (
            <AppText key={i} size="tiny" color={look.mute} center style={styles.fill} maxFontSizeMultiplier={1.3}>
              {t.weekdaysShort[(i + firstWeekday) % 7]}
            </AppText>
          ))}
        </View>
        {monthGrid(shown.year, shown.month, firstWeekday).map((week, w) => (
          <View key={w} style={styles.row}>
            {week.map((day, i) => {
              if (!day) return <View key={i} style={styles.fill} />;
              const picked = day === value;
              return (
                <Pressable
                  key={i}
                  onPress={() => onPick(day)}
                  disabled={day < today}
                  accessibilityRole="button"
                  accessibilityLabel={dayName(day)}
                  accessibilityState={{ selected: picked, disabled: day < today }}
                  style={styles.day}
                >
                  <View style={[styles.circle, picked && { backgroundColor: look.ink }]}>
                    <AppText
                      size="small"
                      weight={picked || day === today ? 'bold' : 'regular'}
                      color={picked ? '#FFFFFF' : look.ink}
                      style={{ opacity: day < today ? 0.35 : 1 }}
                      maxFontSizeMultiplier={1.3}
                    >
                      {fromKey(day).getDate()}
                    </AppText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center' },
  day: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center' },
  circle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});

import { useLocalSearchParams } from 'expo-router';
import Bell from 'lucide-react-native/icons/bell';
import Check from 'lucide-react-native/icons/check';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Badge, Button, Card, Chip, Field, Section, TextButton, askFirst } from '@/components/controls';
import { NotAllowed, ReminderRow } from '@/components/reminder-controls';
import { Sheet, closeSheet } from '@/components/sheet';
import { fromKey, nextRoundHour } from '@/logic/dates';
import { EVERY_DAY, habitWeek } from '@/logic/habits';
import { weekOf } from '@/logic/week';
import { useApp } from '@/state/app-data';

// Add a habit, or edit one when the page is opened with its id.
export default function HabitScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const app = useApp();
  const { goals, today, firstWeekday, look, on, t, dayName } = app;
  const habit = app.habits.find((item) => item.id === id);

  const [title, setTitle] = useState(habit?.title ?? '');
  const [weekdays, setWeekdays] = useState(habit?.weekdays ?? EVERY_DAY);
  const [goalId, setGoalId] = useState(goals.find((goal) => goal.id === habit?.goalId)?.id ?? null);
  const [remindAt, setRemindAt] = useState(habit?.remindAt ?? null);
  const saving = useRef(false);

  const ready = title.trim() !== '' && weekdays !== '';
  const week = weekOf(today, firstWeekday);
  const past = habit ? habitWeek(habit, week, app.habitDays).filter(({ day }) => day <= today) : [];

  function toggleDay(day: string) {
    const all = weekdays.includes(day) ? weekdays.replace(day, '') : weekdays + day;
    setWeekdays([...all].sort().join(''));
  }

  function turnReminder(turnOn: boolean) {
    setRemindAt(turnOn ? nextRoundHour(new Date()) : null);
    if (turnOn) app.allowReminders();
  }

  async function save() {
    if (!ready || saving.current) return;
    saving.current = true;
    try {
      await app.saveHabit({ id: habit?.id, title: title.trim(), goalId, weekdays, remindAt });
      closeSheet();
    } finally {
      saving.current = false;
    }
  }

  function remove() {
    askFirst(t.deleteHabitAsk, t.delete, t.cancel, async () => {
      await app.deleteHabit(habit!.id);
      closeSheet();
    });
  }

  return (
    <Sheet title={habit ? t.editHabit : t.newHabit}>
      <Field
        value={title}
        onChangeText={setTitle}
        placeholder={t.habitPlaceholder}
        accessibilityLabel={t.habitPlaceholder}
        maxLength={60}
        autoFocus={!habit}
        onSubmitEditing={save}
      />

      {past.length > 0 ? (
        <Section title={t.thisWeek}>
          <View style={styles.days}>
            {past.map(({ day, done }) => (
              <Pressable
                key={day}
                onPress={() => app.setHabitDay(habit!.id, day, !done)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                accessibilityLabel={dayName(day)}
                style={[
                  styles.day,
                  { borderColor: done ? look.accent : look.border, backgroundColor: done ? look.accent : '#FFFFFF' },
                ]}
              >
                {done ? (
                  <Check size={20} strokeWidth={3} color={on(look.accent)} />
                ) : (
                  <AppText size="small" weight="medium" maxFontSizeMultiplier={1.3}>
                    {t.weekdaysShort[fromKey(day).getDay()]}
                  </AppText>
                )}
              </Pressable>
            ))}
          </View>
          <AppText size="small" color={look.mute}>
            {t.thisWeekHint}
          </AppText>
        </Section>
      ) : null}

      <Section title={t.whichDays}>
        <View style={styles.days}>
          {week.map((key) => {
            const day = fromKey(key).getDay();
            const picked = weekdays.includes(String(day));
            return (
              <Pressable
                key={day}
                onPress={() => toggleDay(String(day))}
                accessibilityRole="button"
                accessibilityState={{ selected: picked }}
                accessibilityLabel={t.weekdays[day]}
                style={[
                  styles.day,
                  { borderColor: picked ? look.ink : look.border, backgroundColor: picked ? look.ink : '#FFFFFF' },
                ]}
              >
                <AppText size="small" weight="medium" color={picked ? '#FFFFFF' : look.ink} maxFontSizeMultiplier={1.3}>
                  {t.weekdaysShort[day]}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </Section>

      {goals.length > 0 ? (
        <Section title={t.whichLine}>
          <View style={styles.chips}>
            {goals.map((goal) => (
              <Chip
                key={goal.id}
                label={goal.title}
                selected={goalId === goal.id}
                onPress={() => setGoalId(goal.id)}
                start={<Badge goal={goal} size={24} />}
              />
            ))}
            <Chip label={t.noLine} selected={goalId === null} onPress={() => setGoalId(null)} />
          </View>
        </Section>
      ) : null}

      <Card>
        <ReminderRow
          icon={<Bell size={22} color={look.ink} />}
          label={t.remindMe}
          time={remindAt}
          onTurn={turnReminder}
          onTime={setRemindAt}
        />
        {remindAt ? <NotAllowed /> : null}
      </Card>

      <Button label={habit ? t.save : t.addHabit} onPress={save} disabled={!ready} />
      {habit ? <TextButton label={t.deleteHabit} onPress={remove} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  days: { flexDirection: 'row', gap: 6 },
  day: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});

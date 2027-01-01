import { router, useLocalSearchParams } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Badge, Button, Card, Field, Section } from '@/components/controls';
import { Sheet, closeSheet } from '@/components/sheet';
import { addDays, fromKey } from '@/logic/dates';
import { weekOf, weekSummary } from '@/logic/week';
import { useApp } from '@/state/app-data';

// Look back on one week: what happened, two questions, and one thing for the next week.
export default function ReviewScreen() {
  const { week: asked } = useLocalSearchParams<{ week?: string }>();
  const { today, firstWeekday } = useApp();
  const start = asked ?? weekOf(today, firstWeekday)[0];
  // The key gives every week its own page, with its own answers in the boxes.
  return <Week key={start} start={start} />;
}

function Week({ start }: { start: string }) {
  const app = useApp();
  const { today, look, t, tasks, reviews } = app;
  const week = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const { stops, bigStops, habitsDone, habitsAll, lines } = weekSummary(app, week);
  const saved = reviews.find((review) => review.weekStart === start);
  const before = reviews.find((review) => review.weekStart < start && review.focus);
  const chosen = before && addDays(before.weekStart, 7) === start ? before : undefined;
  const kept = tasks.some((task) => task.id === chosen?.taskId && task.completedAt);
  const nextWeek = addDays(start, 7);
  const focusDay = nextWeek < today ? today : nextWeek;
  const earlier = reviews.filter((review) => review.weekStart !== start).slice(0, 8);

  const [wentWell, setWentWell] = useState(saved?.wentWell ?? '');
  const [wasHard, setWasHard] = useState(saved?.wasHard ?? '');
  const [focus, setFocus] = useState(saved?.focus ?? '');
  const saving = useRef(false);
  const ready = [wentWell, wasHard, focus].some((text) => text.trim() !== '');

  const shortDay = (key: string) => t.shortDate(fromKey(key).getDate(), t.months[fromKey(key).getMonth()]);
  const range = (from: string) => t.weekRange(shortDay(from), shortDay(addDays(from, 6)));

  async function save() {
    if (!ready || saving.current) return;
    saving.current = true;
    try {
      const answers = { wentWell: wentWell.trim(), wasHard: wasHard.trim(), focus: focus.trim() };
      await app.saveReview({ weekStart: start, ...answers }, focusDay);
      closeSheet();
    } finally {
      saving.current = false;
    }
  }

  const figures = [
    { value: String(stops), label: t.weekStops(stops) },
    { value: String(bigStops.length), label: t.weekBigStops(bigStops.length) },
    ...(habitsAll > 0 ? [{ value: t.countOf(habitsDone, habitsAll), label: t.weekHabits }] : []),
  ];

  return (
    <Sheet title={t.weekTitle}>
      <AppText color={look.mute}>{range(start)}</AppText>

      {stops + bigStops.length + habitsDone > 0 ? (
        <View style={[styles.figures, { backgroundColor: look.ink }]}>
          {figures.map(({ value, label }) => (
            <View key={label} style={styles.figure}>
              <AppText size="title" weight="bold" color="#FFFFFF" center>
                {value}
              </AppText>
              <AppText size="small" color="#FFFFFF" center>
                {label}
              </AppText>
            </View>
          ))}
        </View>
      ) : (
        <Card>
          <AppText>{t.weekQuiet}</AppText>
        </Card>
      )}

      {lines.length > 0 ? (
        <Section title={t.weekLines}>
          {lines.map(({ goal, stops: count }) => (
            <View key={goal.id} style={styles.row}>
              <Badge goal={goal} />
              <AppText weight="medium" style={styles.fill}>
                {goal.title}
              </AppText>
              <AppText size="small" color={look.mute}>
                {t.stopsCount(count)}
              </AppText>
            </View>
          ))}
        </Section>
      ) : null}

      {chosen ? (
        <Section title={t.lastFocus}>
          <View style={styles.row}>
            {kept ? <Check size={22} strokeWidth={3} color={look.accent} /> : null}
            <AppText style={styles.fill}>{chosen.focus}</AppText>
          </View>
        </Section>
      ) : null}

      <Section title={t.wentWell}>
        <Field
          value={wentWell}
          onChangeText={setWentWell}
          placeholder={t.wentWellPlaceholder}
          accessibilityLabel={t.wentWell}
          maxLength={300}
          multiline
          submitBehavior="blurAndSubmit"
          quiet
        />
      </Section>
      <Section title={t.wasHard}>
        <Field
          value={wasHard}
          onChangeText={setWasHard}
          placeholder={t.wasHardPlaceholder}
          accessibilityLabel={t.wasHard}
          maxLength={300}
          multiline
          submitBehavior="blurAndSubmit"
          quiet
        />
      </Section>
      <Section title={t.focus}>
        <Field value={focus} onChangeText={setFocus} placeholder={t.focusPlaceholder} accessibilityLabel={t.focus} />
        {saved?.taskId ? null : (
          <AppText size="small" color={look.mute}>
            {t.focusHint(app.dayName(focusDay))}
          </AppText>
        )}
      </Section>
      <Button label={t.save} onPress={save} disabled={!ready} />

      {earlier.length > 0 ? (
        <Section title={t.earlierWeeks}>
          {earlier.map((review) => (
            <Pressable
              key={review.weekStart}
              onPress={() => router.setParams({ week: review.weekStart })}
              accessibilityRole="button"
              style={[styles.earlier, { borderTopColor: look.border }]}
            >
              <AppText weight="medium">{range(review.weekStart)}</AppText>
              <AppText size="small" color={look.mute} numberOfLines={2}>
                {review.wentWell || review.focus || review.wasHard}
              </AppText>
            </Pressable>
          ))}
        </Section>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  figures: { flexDirection: 'row', borderRadius: 26, paddingVertical: 18, paddingHorizontal: 10 },
  figure: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 36 },
  earlier: { minHeight: 60, justifyContent: 'center', paddingVertical: 10, borderTopWidth: 1 },
});

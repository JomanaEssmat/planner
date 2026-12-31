import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { AppText } from '@/components/app-text';
import { Button, Field } from '@/components/controls';
import { Sheet, closeSheet } from '@/components/sheet';
import { addDays } from '@/logic/dates';
import { PAUSE_DAYS, daysBetween, oneADay, pauseUntil, smallerStep, waitingStops } from '@/logic/detour';
import { pathDown } from '@/logic/route';
import { useApp } from '@/state/app-data';

type Choice = 'smaller' | 'time' | 'pause';

// A missed day is not a failure. Here the line gets another way forward.
export default function DetourScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { goals, tasks, today, look, t, rtl, colorOf, dayName, takeDetour } = useApp();
  const goal = goals.find((item) => item.id === id);
  const waiting = waitingStops(tasks, id, today);
  const first = waiting[0];

  const [choice, setChoice] = useState<Choice>('smaller');
  const [smaller, setSmaller] = useState(first?.title ?? '');
  const saving = useRef(false);
  if (!goal || !first) return <Sheet title={t.detourTitle}>{null}</Sheet>;

  const until = addDays(today, PAUSE_DAYS);
  const days = daysBetween(first.dueDate, today);
  const ready = choice !== 'smaller' || smaller.trim() !== '';

  async function go() {
    if (!ready || saving.current) return;
    saving.current = true;
    const moves = {
      smaller: () => smallerStep(waiting, today, smaller.trim()),
      time: () => oneADay(waiting, today),
      pause: () => pauseUntil(tasks, id, until),
    }[choice]();
    try {
      await takeDetour(id, moves, choice === 'pause' ? until : null);
      closeSheet();
    } finally {
      saving.current = false;
    }
  }

  const choices: { key: Choice; title: string; text: string }[] = [
    { key: 'smaller', title: t.smaller, text: t.smallerText },
    { key: 'time', title: t.moreTime, text: t.moreTimeText },
    { key: 'pause', title: t.pause, text: t.pauseText(dayName(until)) },
  ];

  const bend = {
    smaller: smaller.trim() || t.smaller,
    time: first.title,
    pause: t.pausedUntil(dayName(until)),
  }[choice];
  const color = colorOf(goal);
  const side = (x: number) => (rtl ? 100 - x : x);

  return (
    <Sheet title={t.detourTitle}>
      <AppText color={look.mute}>{days >= 2 ? t.detourCard(goal.title, days) : t.detourCalm}</AppText>

      <View>
        <View style={styles.drawing}>
        <Svg width={100} height={210}>
          <Path
            d={`M${side(22)} 35 V175`}
            stroke={look.border}
            strokeWidth={9}
            strokeDasharray="1 16"
            strokeLinecap="round"
          />
          <Path
            d={pathDown([{ x: side(22), y: 35 }, { x: side(76), y: 105 }, { x: side(22), y: 175 }])}
            stroke={color}
            strokeWidth={11}
            strokeLinejoin="round"
            fill="none"
          />
          <Circle cx={side(22)} cy={35} r={12} fill={look.ink} />
          <Circle cx={side(76)} cy={105} r={16} fill="#FFFFFF" stroke={look.ink} strokeWidth={6} />
          <Circle cx={side(76)} cy={105} r={5.5} fill={color} />
          <Circle cx={side(22)} cy={175} r={12} fill="#FFFFFF" stroke={look.ink} strokeWidth={4.5} />
        </Svg>
        </View>
        <View style={[styles.words, { paddingStart: 52 }]}>
          <AppText weight="medium">{t.detourStart}</AppText>
        </View>
        <View style={[styles.words, { paddingStart: 108 }]}>
          <AppText weight="bold" numberOfLines={2}>
            {bend}
          </AppText>
          {choice === 'pause' ? null : (
            <AppText size="small" color={look.mute}>
              {t.tomorrow}
            </AppText>
          )}
        </View>
        <View style={[styles.words, { paddingStart: 52 }]}>
          <AppText weight="medium">{t.detourEnd}</AppText>
        </View>
      </View>

      <View style={styles.choices}>
        {choices.map(({ key, title, text }) => {
          const picked = key === choice;
          return (
            <Pressable
              key={key}
              onPress={() => setChoice(key)}
              accessibilityRole="radio"
              accessibilityState={{ checked: picked }}
              style={[styles.choice, { borderColor: picked ? look.ink : look.border, borderWidth: picked ? 3 : 1, margin: picked ? 0 : 2 }]}
            >
              <View style={[styles.radio, { borderColor: picked ? look.ink : look.mute, borderWidth: picked ? 7 : 2 }]} />
              <View style={styles.fill}>
                <AppText weight="bold">{title}</AppText>
                <AppText size="small" color={look.mute}>
                  {text}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      {choice === 'smaller' ? (
        <Field
          value={smaller}
          onChangeText={setSmaller}
          placeholder={t.smallerPlaceholder}
          accessibilityLabel={t.smallerPlaceholder}
          onSubmitEditing={go}
        />
      ) : null}
      <Button label={t.takeRoute} color={look.ink} onPress={go} disabled={!ready} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  drawing: { position: 'absolute', start: 0, top: 0 },
  words: { height: 70, justifyContent: 'center' },
  choices: { gap: 8 },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, backgroundColor: '#FFFFFF', padding: 14 },
  radio: { width: 24, height: 24, borderRadius: 12 },
});

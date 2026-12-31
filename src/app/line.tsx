import { router, useLocalSearchParams } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import Plus from 'lucide-react-native/icons/plus';
import X from 'lucide-react-native/icons/x';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button, Chip, Field, Section, TextButton, askFirst } from '@/components/controls';
import { Sheet, closeSheet } from '@/components/sheet';
import { templates } from '@/i18n/templates';
import { useApp } from '@/state/app-data';

// Add a line (a goal), or edit one when the page is opened with its id.
export default function LineScreen() {
  const { id, template } = useLocalSearchParams<{ id?: string; template?: string }>();
  const { goals, look, on, t, language, saveGoal, deleteGoal } = useApp();
  const goal = goals.find((item) => item.id === id);
  const route = templates[language].find((item) => item.key === template);

  const [title, setTitle] = useState(goal?.title ?? route?.title ?? '');
  const [color, setColor] = useState((goal?.color ?? route?.color ?? goals.length) % look.lines.length);
  const [why, setWhy] = useState(goal?.why ?? route?.why ?? '');
  const [stops, setStops] = useState(() => (route?.stops ?? []).map((stop, key) => ({ key, ...stop })));
  const saving = useRef(false);
  const ready = title.trim() !== '';

  async function save() {
    if (!ready || saving.current) return;
    saving.current = true;
    try {
      const filled = stops.filter((stop) => stop.title.trim());
      const saved = await saveGoal(
        { id: goal?.id, title: title.trim(), color, why: why.trim() },
        filled.map((stop) => ({ title: stop.title.trim(), target: stop.target ?? null, proof: stop.proof }))
      );
      if (goal) closeSheet();
      else router.replace({ pathname: '/goal', params: { id: saved } });
    } finally {
      saving.current = false;
    }
  }

  function remove() {
    askFirst(t.deleteLineAsk, t.delete, t.cancel, async () => {
      await deleteGoal(goal!.id);
      router.dismissTo('/plan');
    });
  }

  return (
    <Sheet title={goal ? t.editLine : t.newLine}>
      <Section title={t.lineName}>
        <Field
          value={title}
          onChangeText={setTitle}
          placeholder={t.linePlaceholder}
          accessibilityLabel={t.lineName}
          maxLength={40}
          autoFocus={!goal && !route}
          onSubmitEditing={save}
        />
      </Section>
      <Section title={t.why}>
        <Field
          value={why}
          onChangeText={setWhy}
          placeholder={t.whyPlaceholder}
          accessibilityLabel={t.why}
          onSubmitEditing={save}
        />
        <AppText size="small" color={look.mute}>
          {t.whyHint}
        </AppText>
      </Section>
      {goal ? null : (
        <Section title={t.bigStops}>
          {stops.map((stop, i) => (
            <View key={stop.key} style={styles.stop}>
              <View style={styles.fill}>
                <Field
                  value={stop.title}
                  onChangeText={(text) => setStops(stops.map((item) => (item === stop ? { ...stop, title: text } : item)))}
                  placeholder={t.bigStopPlaceholder}
                  accessibilityLabel={`${t.bigStops} ${i + 1}`}
                  maxLength={60}
                  quiet
                />
              </View>
              <Pressable
                onPress={() => setStops(stops.filter((item) => item !== stop))}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t.removeStop(stop.title)}
              >
                <X size={22} color={look.mute} />
              </Pressable>
            </View>
          ))}
          <View style={styles.start}>
            <Chip
              label={t.addBigStop}
              selected={false}
              onPress={() => setStops([...stops, { key: Math.max(-1, ...stops.map((stop) => stop.key)) + 1, title: '', proof: '' }])}
              start={<Plus size={17} color={look.ink} />}
            />
          </View>
        </Section>
      )}
      <Section title={t.lineColor}>
        <View style={styles.colors}>
          {look.lines.map((value, i) => (
            <Pressable
              key={value}
              onPress={() => setColor(i)}
              accessibilityRole="button"
              accessibilityLabel={t.colorLabel(i + 1)}
              accessibilityState={{ selected: i === color }}
              style={[styles.color, { backgroundColor: value }]}
            >
              {i === color ? <Check size={24} strokeWidth={3} color={on(value)} /> : null}
            </Pressable>
          ))}
        </View>
      </Section>
      <Button label={goal ? t.save : t.addLine} onPress={save} disabled={!ready} />
      {goal ? <TextButton label={t.deleteLine} onPress={remove} /> : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  start: { alignItems: 'flex-start' },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  colors: { flexDirection: 'row', gap: 12 },
  color: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
});

import { useLocalSearchParams } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button, Field, Section, TextButton, askFirst } from '@/components/controls';
import { Sheet, closeSheet } from '@/components/sheet';
import { useApp } from '@/state/app-data';

// Add a line (a goal), or edit one when the page is opened with its id.
export default function LineScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { goals, look, on, t, saveGoal, deleteGoal } = useApp();
  const goal = goals.find((item) => item.id === id);

  const [title, setTitle] = useState(goal?.title ?? '');
  const [color, setColor] = useState((goal?.color ?? goals.length) % look.lines.length);
  const saving = useRef(false);
  const ready = title.trim() !== '';

  async function save() {
    if (!ready || saving.current) return;
    saving.current = true;
    try {
      await saveGoal({ id: goal?.id, title: title.trim(), color });
      closeSheet();
    } finally {
      saving.current = false;
    }
  }

  function remove() {
    askFirst(t.deleteLineAsk, t.delete, t.cancel, async () => {
      await deleteGoal(goal!.id);
      closeSheet();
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
          autoFocus={!goal}
          onSubmitEditing={save}
        />
      </Section>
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
  colors: { flexDirection: 'row', gap: 12 },
  color: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' },
});

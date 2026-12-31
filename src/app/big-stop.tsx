import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button, Chip, Field, Section, TextButton, askFirst } from '@/components/controls';
import { Sheet, closeSheet } from '@/components/sheet';
import { useApp } from '@/state/app-data';

// Add a big stop to a line, or edit one when the page is opened with its id.
export default function BigStopScreen() {
  const { id, line } = useLocalSearchParams<{ id?: string; line?: string }>();
  const { milestones, bigStopsOf, look, t, saveBigStop, swapBigStops, deleteBigStop } = useApp();
  const stop = milestones.find((item) => item.id === id);
  const all = bigStopsOf(stop?.goalId ?? line ?? '');
  const place = stop ? all.indexOf(stop) : all.length;

  const [title, setTitle] = useState(stop?.title ?? '');
  const [target, setTarget] = useState(stop?.target ? String(stop.target) : '');
  const saving = useRef(false);
  const ready = title.trim() !== '';

  async function save() {
    if (!ready || saving.current) return;
    saving.current = true;
    try {
      await saveBigStop({
        id: stop?.id,
        goalId: stop?.goalId ?? line!,
        title: title.trim(),
        target: Number(target) || null,
        position: stop?.position ?? (all.at(-1)?.position ?? -1) + 1,
        proof: stop?.proof ?? '',
      });
      closeSheet();
    } finally {
      saving.current = false;
    }
  }

  function remove() {
    askFirst(t.deleteBigStopAsk, t.delete, t.cancel, async () => {
      await deleteBigStop(stop!.id);
      closeSheet();
    });
  }

  return (
    <Sheet title={stop ? t.editBigStop : t.newBigStop}>
      <Field
        value={title}
        onChangeText={setTitle}
        placeholder={t.bigStopPlaceholder}
        accessibilityLabel={t.bigStopPlaceholder}
        maxLength={60}
        autoFocus={!stop}
        onSubmitEditing={save}
      />
      <Section title={t.howMany}>
        <Field
          value={target}
          onChangeText={(text) => setTarget(onlyDigits(text))}
          placeholder={t.howManyPlaceholder}
          accessibilityLabel={t.howMany}
          keyboardType="number-pad"
          maxLength={5}
        />
        <AppText size="small" color={look.mute}>
          {t.howManyHint}
        </AppText>
      </Section>
      {stop && all.length > 1 ? (
        <View style={styles.row}>
          {place > 0 ? (
            <Chip label={t.earlier} selected={false} onPress={() => swapBigStops(stop, all[place - 1])} />
          ) : null}
          {place < all.length - 1 ? (
            <Chip label={t.laterPlace} selected={false} onPress={() => swapBigStops(stop, all[place + 1])} />
          ) : null}
        </View>
      ) : null}
      <Button label={stop ? t.save : t.addBigStop} onPress={save} disabled={!ready} />
      {stop ? <TextButton label={t.deleteBigStop} onPress={remove} /> : null}
    </Sheet>
  );
}

// Keeps numbers only. An Arabic keyboard types ٥٠, so those are turned into 50.
function onlyDigits(text: string) {
  return text.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/\D/g, '');
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });

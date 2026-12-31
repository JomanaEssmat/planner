import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Share, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button, Chip, Field, Section, TextButton } from '@/components/controls';
import { Screen, goBack } from '@/components/screen';
import { SmallLine } from '@/components/small-line';
import { useApp } from '@/state/app-data';

// Every arrival becomes proof: a line for the CV, and a post to share.
export default function ArrivedScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { milestones, goals, bigStopsOf, look, on, t, colorOf, saveProof, setBigStopDone } = useApp();
  const stop = milestones.find((item) => item.id === id);

  const [proof, setProof] = useState(stop?.proof ?? '');
  const [kind, setKind] = useState<'cv' | 'post'>('cv');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  if (!stop) return <Screen title="" back>{null}</Screen>;

  const goal = goals.find((item) => item.id === stop.goalId);
  const all = bigStopsOf(stop.goalId);
  const reached = all.filter((item) => item.completedAt).length;
  const color = colorOf(goal);
  const text = proof.trim() || stop.title;
  const ready = kind === 'cv' ? text : t.linkedInPost(stop.title, text);

  async function copy() {
    await Clipboard.setStringAsync(ready);
    setCopied(true);
  }

  async function save() {
    await saveProof(stop!.id, proof.trim());
    goBack();
  }

  async function undo() {
    await setBigStopDone(stop!.id, false);
    goBack();
  }

  return (
    <Screen title={t.arrived} subtitle={goal?.title} back>
      <View style={[styles.hero, { backgroundColor: color }]}>
        <AppText size="heading" weight="bold" color={on(color)}>
          {stop.title}
        </AppText>
        <AppText size="small" color={on(color)}>
          {t.bigProgress(reached, all.length)}
        </AppText>
        <View style={styles.picture}>
          <SmallLine count={Math.min(5, Math.max(2, reached))} color={look.ink} shape={3} width={260} end="#FFFFFF" />
        </View>
      </View>

      <Section title={t.proofTitle}>
        <AppText size="small" color={look.mute}>
          {t.proofHint}
        </AppText>
        <Field
          value={proof}
          onChangeText={(value) => {
            setProof(value);
            setCopied(false);
          }}
          placeholder={stop.title}
          accessibilityLabel={t.cvLine}
          multiline
          submitBehavior="blurAndSubmit"
          maxLength={300}
        />
        <View style={styles.row}>
          {(['cv', 'post'] as const).map((key) => (
            <Chip
              key={key}
              label={key === 'cv' ? t.cvLine : t.linkedIn}
              selected={kind === key}
              onPress={() => {
                setKind(key);
                setCopied(false);
              }}
            />
          ))}
        </View>
        {kind === 'post' ? (
          <View style={[styles.post, { borderColor: look.border }]}>
            <AppText size="small">{ready}</AppText>
          </View>
        ) : null}
        <View style={styles.row}>
          <Button small label={copied ? t.copied : t.copy} color={look.ink} onPress={copy} />
          {Platform.OS === 'web' ? null : (
            <Button small label={t.share} color={look.ink} onPress={() => Share.share({ message: ready })} />
          )}
        </View>
      </Section>

      <Button label={t.saveToWins} onPress={save} />
      <TextButton label={t.notYet} onPress={undo} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 26, padding: 20, gap: 4 },
  picture: { alignItems: 'center', paddingTop: 12 },
  post: { borderWidth: 1, borderRadius: 18, backgroundColor: '#FFFFFF', padding: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});

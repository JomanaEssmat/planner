import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import Check from 'lucide-react-native/icons/check';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button, Chip, EmptyState } from '@/components/controls';
import { Screen } from '@/components/screen';
import { dayKey } from '@/logic/dates';
import { joinParts } from '@/logic/writing';
import { useApp } from '@/state/app-data';

export default function WinsScreen() {
  const { tasks, milestones, goals, look, t, rtl, on, colorOf, dayName } = useApp();
  const [onlyBig, setOnlyBig] = useState(false);
  const [copied, setCopied] = useState(false);

  const newest = (a: { completedAt: string | null }, b: { completedAt: string | null }) =>
    b.completedAt!.localeCompare(a.completedAt!);
  const big = milestones.filter((stop) => stop.completedAt).map((stop) => ({ ...stop, big: true })).sort(newest);
  const small = tasks.filter((task) => task.completedAt).map((task) => ({ ...task, proof: '', big: false }));
  const wins = onlyBig && big.length > 0 ? big : [...big, ...small].sort(newest);
  const lines = big.map((stop) => stop.proof || stop.title);

  async function copyAll() {
    await Clipboard.setStringAsync(lines.map((line) => `• ${line}`).join('\n'));
    setCopied(true);
  }

  return (
    <Screen title={t.winsTitle} subtitle={wins.length > 0 ? t.winsCount(wins.length) : undefined}>
      {big.length > 0 ? (
        <>
          <View style={[styles.card, { backgroundColor: look.ink }]}>
            <View style={styles.cardWords}>
              <AppText weight="bold" color="#FFFFFF">
                {t.cvCard}
              </AppText>
              <AppText size="small" color="#FFFFFF">
                {t.cvCardText(lines.length)}
              </AppText>
            </View>
            <Button small label={copied ? t.copied : t.copyAll} color="#FFFFFF" onPress={copyAll} />
          </View>
          <View style={styles.chips}>
            <Chip label={t.all} selected={!onlyBig} onPress={() => setOnlyBig(false)} />
            <Chip label={t.bigStops} selected={onlyBig} onPress={() => setOnlyBig(true)} />
          </View>
        </>
      ) : null}
      {wins.length > 0 ? <Button label={t.weekReview} color="#FFFFFF" onPress={() => router.push('/review')} /> : null}
      {wins.length === 0 ? (
        <EmptyState title={t.winsEmptyTitle} text={t.winsEmptyText} />
      ) : (
        <View>
          {wins.map((win, i) => {
            const goal = goals.find((item) => item.id === win.goalId);
            const color = colorOf(goal);
            const day = dayName(dayKey(new Date(win.completedAt!)));
            return (
              <Pressable
                key={win.id}
                onPress={() => router.push({ pathname: win.big ? '/arrived' : '/task', params: { id: win.id } })}
                accessibilityRole="button"
                style={styles.row}
              >
                {i < wins.length - 1 ? <View style={[styles.line, { backgroundColor: color }]} /> : null}
                <View style={styles.place}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: color, borderColor: win.big ? look.ink : look.background },
                      win.big && styles.bigDot,
                    ]}
                  >
                    <Check size={win.big ? 18 : 14} strokeWidth={3.2} color={on(color)} />
                  </View>
                </View>
                <View style={styles.words}>
                  <AppText weight={win.big ? 'bold' : 'medium'}>{win.title}</AppText>
                  <AppText size="small" color={look.mute} joined>
                    {joinParts(goal ? [goal.title, day] : [day], rtl ? 'rtl' : 'ltr')}
                  </AppText>
                  {win.proof ? (
                    <View style={[styles.proof, { borderColor: look.border }]}>
                      <AppText size="small">{win.proof}</AppText>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, borderRadius: 24, padding: 18 },
  cardWords: { flexGrow: 1, flexShrink: 1 },
  chips: { flexDirection: 'row', gap: 8 },
  row: { flexDirection: 'row', gap: 14, minHeight: 72 },
  line: { position: 'absolute', start: 14, top: 18, bottom: -18, width: 8 },
  place: { width: 36, alignItems: 'center' },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 3, marginTop: 4, alignItems: 'center', justifyContent: 'center' },
  bigDot: { width: 36, height: 36, borderRadius: 18, borderWidth: 4, marginTop: 0 },
  words: { flex: 1, paddingTop: 5, paddingBottom: 16 },
  proof: { borderWidth: 1, borderRadius: 16, backgroundColor: '#FFFFFF', padding: 12, marginTop: 8 },
});

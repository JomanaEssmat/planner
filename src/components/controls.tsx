// The small pieces that screens are built from.

import type { ReactNode } from 'react';
import { Alert, Platform, Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import type { Goal } from '@/db/queries';
import { badgeLetter } from '@/logic/today';
import { writingDirection } from '@/logic/writing';
import { useApp } from '@/state/app-data';
import { AppText, fonts } from './app-text';

type ButtonProps = { label: string; onPress: () => void; color?: string; disabled?: boolean; small?: boolean };

export function Button({ label, onPress, color, disabled, small }: ButtonProps) {
  const { look, on } = useApp();
  const background = color ?? look.accent;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        small ? styles.smallButton : styles.button,
        { backgroundColor: background, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
      ]}
    >
      <AppText size={small ? 'small' : 'body'} weight="bold" color={on(background)} center>
        {label}
      </AppText>
    </Pressable>
  );
}

// A quiet button with only words, for things like "Delete stop".
export function TextButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.textButton}>
      <AppText weight="medium" color="#B3261E" center>
        {label}
      </AppText>
    </Pressable>
  );
}

type ChipProps = { label: string; selected: boolean; onPress: () => void; start?: ReactNode };

export function Chip({ label, selected, onPress, start }: ChipProps) {
  const { look } = useApp();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        { borderColor: look.border, backgroundColor: '#FFFFFF' },
        selected && { borderColor: look.ink, backgroundColor: look.ink },
      ]}
    >
      {start}
      <AppText size="small" weight="medium" color={selected ? '#FFFFFF' : look.ink} style={styles.shrink}>
        {label}
      </AppText>
    </Pressable>
  );
}

// The round letter that stands for a line.
export function Badge({ goal, size = 28 }: { goal: Goal | undefined; size?: number }) {
  const { colorOf, on } = useApp();
  const color = colorOf(goal);
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
      {goal ? (
        <AppText
          weight="bold"
          color={on(color)}
          allowFontScaling={false}
          style={{ fontSize: size * 0.42, lineHeight: size * 0.7 }}
        >
          {badgeLetter(goal.title)}
        </AppText>
      ) : null}
    </View>
  );
}

// "quiet" is a thinner box, for when there are many of them.
export function Field({ quiet, ...props }: TextInputProps & { quiet?: boolean }) {
  const { look, rtl } = useApp();
  const text = props.value || props.placeholder || '';
  return (
    <TextInput
      placeholderTextColor={look.mute}
      maxLength={120}
      returnKeyType="done"
      {...props}
      style={[
        styles.field,
        {
          color: look.ink,
          borderColor: look.ink,
          textAlign: rtl ? 'right' : 'left',
          writingDirection: writingDirection(text, rtl ? 'rtl' : 'ltr'),
        },
        quiet && { borderColor: look.border, borderWidth: 1.5, minHeight: 50, fontSize: 16 },
        props.multiline && { minHeight: 110, textAlignVertical: 'top' },
      ]}
    />
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText weight="bold" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  );
}

export function Card({ children }: { children: ReactNode }) {
  const { look } = useApp();
  return <View style={[styles.card, { borderColor: look.border }]}>{children}</View>;
}

// What a screen shows before there is anything in it.
export function EmptyState({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  const { look } = useApp();
  return (
    <Card>
      <View style={styles.track}>
        <View style={[styles.trackLine, { backgroundColor: look.lines[0] }]} />
        {[0, 1, 2].map((stop) => (
          <View key={stop} style={[styles.stop, { borderColor: look.ink }]} />
        ))}
      </View>
      <View>
        <AppText size="heading" weight="bold">
          {title}
        </AppText>
        <AppText color={look.mute}>{text}</AppText>
      </View>
      {children}
    </Card>
  );
}

export function askFirst(question: string, yes: string, no: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(question)) onYes();
    return;
  }
  Alert.alert(question, undefined, [
    { text: no, style: 'cancel' },
    { text: yes, style: 'destructive', onPress: onYes },
  ]);
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  button: { minHeight: 54, borderRadius: 27, paddingHorizontal: 24, paddingVertical: 12, justifyContent: 'center' },
  smallButton: { minHeight: 44, borderRadius: 22, paddingHorizontal: 18, paddingVertical: 8, justifyContent: 'center' },
  textButton: { minHeight: 44, justifyContent: 'center' },
  chip: {
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: '100%',
  },
  badge: { alignItems: 'center', justifyContent: 'center' },
  field: {
    minHeight: 56,
    borderWidth: 2.5,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 17,
    fontFamily: fonts.medium,
  },
  section: { gap: 10 },
  card: { backgroundColor: '#FFFFFF', borderWidth: 1, borderRadius: 24, padding: 18, gap: 16 },
  track: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 28 },
  trackLine: { position: 'absolute', start: 4, end: 4, height: 8, borderRadius: 4 },
  stop: { width: 24, height: 24, borderRadius: 12, borderWidth: 4, backgroundColor: '#FFFFFF' },
});

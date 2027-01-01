import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Platform, Share, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button, Chip, Field, Section } from '@/components/controls';
import { Sheet } from '@/components/sheet';
import { helpMessage } from '@/logic/help';
import { weekOf } from '@/logic/week';
import { useApp } from '@/state/app-data';

// The chat button opens this: choose a question, read the message, then take it to any chat app.
export default function ChatScreen() {
  const app = useApp();
  const { t, look, today } = app;
  const [picked, setPicked] = useState(0);
  const [own, setOwn] = useState('');
  const [copied, setCopied] = useState(false);

  const ask = own.trim() || t.help.questions[picked].ask;
  const message = helpMessage(app, ask, today, weekOf(today, app.firstWeekday), app);

  async function copy() {
    await Clipboard.setStringAsync(message);
    setCopied(true);
  }

  return (
    <Sheet title={t.help.title}>
      <View style={styles.row}>
        {t.help.questions.map((question, i) => (
          <Chip
            key={question.label}
            label={question.label}
            selected={!own.trim() && picked === i}
            onPress={() => {
              setPicked(i);
              setOwn('');
              setCopied(false);
            }}
          />
        ))}
      </View>
      <Field
        quiet
        value={own}
        onChangeText={(value) => {
          setOwn(value);
          setCopied(false);
        }}
        placeholder={t.help.own}
        accessibilityLabel={t.help.own}
        maxLength={300}
      />
      <Section title={t.help.preview}>
        <View style={[styles.message, { borderColor: look.border }]}>
          <AppText size="small" selectable>
            {message}
          </AppText>
        </View>
        <AppText size="small" color={look.mute}>
          {t.help.note}
        </AppText>
        <View style={styles.row}>
          <Button small label={copied ? t.copied : t.copy} onPress={copy} />
          {Platform.OS === 'web' ? null : (
            <Button small label={t.share} color={look.ink} onPress={() => Share.share({ message })} />
          )}
        </View>
      </Section>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  message: { borderWidth: 1, borderRadius: 18, backgroundColor: '#FFFFFF', padding: 14 },
});

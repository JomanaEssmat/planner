import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { chooseFile, shareFile } from '@/backup/files';
import { readFile } from '@/db/backup';
import { dayKey } from '@/logic/dates';
import { useApp } from '@/state/app-data';
import { AppText } from './app-text';
import { Button, Card, askFirst } from './controls';

// Save everything as a file, or open a file that was saved before.
export function DataCard() {
  const { look, t, today, dayName, makeCopy, openFile } = useApp();
  const [message, setMessage] = useState('');

  // Any problem on the way shows a sentence instead of breaking the screen.
  async function safely(work: () => Promise<string>) {
    try {
      setMessage(await work());
    } catch (error) {
      console.warn('The file did not work:', error);
      setMessage(t.fileFailed);
    }
  }

  const save = () =>
    safely(async () => {
      await shareFile(`swervo-${today}.json`, await makeCopy());
      return '';
    });

  const open = () =>
    safely(async () => {
      const text = await chooseFile();
      if (text === null) return '';
      const file = readFile(text);
      if (file === 'unknown') return t.fileUnknown;
      if (file === 'newer') return t.fileNewer;
      if (file.kind === 'copy') {
        const day = dayName(dayKey(new Date(file.copy.savedAt)));
        askFirst(t.openCopyAsk(day), t.replace, t.cancel, () =>
          safely(async () => {
            await openFile(file);
            return t.copyOpened;
          })
        );
        return '';
      }
      const added = await openFile(file);
      const some = added && added.lines + added.stops + added.wins > 0;
      return some ? t.oldAdded(added.lines, added.stops, added.wins) : t.oldNothing;
    });

  return (
    <Card>
      <AppText>{t.dataText}</AppText>
      <View style={styles.row}>
        <Button small label={t.saveCopy} color={look.ink} onPress={save} />
        <Button small label={t.openCopy} color={look.background} onPress={open} />
      </View>
      {message ? (
        <AppText weight="medium" accessibilityLiveRegion="polite">
          {message}
        </AppText>
      ) : null}
      <AppText size="small" color={look.mute}>
        {t.copyHint}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 } });

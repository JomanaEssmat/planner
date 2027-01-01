import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button, Chip, Section } from '@/components/controls';
import { Direction } from '@/components/direction';
import { Logo } from '@/components/logo';
import { goBack } from '@/components/screen';
import { quiz, styleFrom } from '@/i18n/quiz';
import { useApp } from '@/state/app-data';
import { looks, styleNames, type StyleName } from '@/theme/styles';

// The first time: a hello, three questions, and the style they lead to.
// From the Me screen it opens again with ?again=1 and starts at the questions.
export default function WelcomeScreen() {
  const { again } = useLocalSearchParams<{ again?: string }>();
  const { language, look, on, t, setLanguage, finishWelcome } = useApp();
  const insets = useSafeAreaInsets();
  const [started, setStarted] = useState(again === '1');
  const [answers, setAnswers] = useState<StyleName[]>([]);
  const [picked, setPicked] = useState<StyleName | null>(null); // a style chosen by hand at the end

  const questions = quiz[language];
  const question = questions[answers.length];
  const result = question ? null : (picked ?? styleFrom(answers));
  const shown = result ? looks[result] : look;

  async function finish(style?: StyleName) {
    await finishWelcome(style);
    if (again) goBack();
    else router.replace('/');
  }

  function back() {
    setPicked(null);
    if (answers.length > 0) setAnswers(answers.slice(0, -1));
    else if (again) goBack();
    else setStarted(false);
  }

  return (
    <Direction style={[styles.fill, { backgroundColor: shown.background }]}>
      <ScrollView
        contentContainerStyle={[styles.page, { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 }]}
      >
        {!started ? (
          <>
            <View style={styles.hello}>
              <Logo size={112} />
              <AppText size="title" weight="bold" center accessibilityRole="header">
                {t.appName}
              </AppText>
              <AppText color={look.mute} center>
                {t.welcomeText}
              </AppText>
            </View>
            <View style={styles.languages}>
              <Chip label="English" selected={language === 'en'} onPress={() => setLanguage('en')} />
              <Chip label="عربي" selected={language === 'ar'} onPress={() => setLanguage('ar')} />
            </View>
            <View style={styles.buttons}>
              <Button label={t.start} onPress={() => setStarted(true)} />
              <Button label={t.skip} color={look.background} onPress={() => finish()} />
            </View>
          </>
        ) : question ? (
          <>
            <Steps at={answers.length} count={questions.length} />
            <View>
              <AppText size="small" color={look.mute}>
                {t.questionOf(answers.length + 1, questions.length)}
              </AppText>
              <AppText size="title" weight="bold" accessibilityRole="header">
                {question.ask}
              </AppText>
            </View>
            <View style={styles.answers}>
              {question.answers.map(({ style, text }) => (
                <Pressable
                  key={style}
                  onPress={() => setAnswers([...answers, style])}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.answer, { borderColor: pressed ? look.ink : look.border }]}
                >
                  <AppText weight="medium">{text}</AppText>
                </Pressable>
              ))}
            </View>
            <Button label={t.back} color={look.background} onPress={back} />
          </>
        ) : result ? (
          <>
            <View style={[styles.result, { backgroundColor: shown.ink }]}>
              <AppText color="#FFFFFF">{t.yourStyleIs}</AppText>
              <AppText size="title" weight="bold" color="#FFFFFF" accessibilityRole="header">
                {t.styles[result]}
              </AppText>
              <View style={styles.colors}>
                {shown.lines.map((color) => (
                  <View key={color} style={[styles.color, { backgroundColor: color }]} />
                ))}
              </View>
              <AppText color="#FFFFFF">{t.styleText[result]}</AppText>
              <View style={[styles.words, { backgroundColor: shown.lines[0] }]}>
                <AppText weight="medium" color={on(shown.lines[0])}>
                  {t.tone[result]}
                </AppText>
              </View>
            </View>
            <Section title={t.orAnother}>
              <View style={styles.languages}>
                {styleNames.map((name) => (
                  <Chip key={name} label={t.styles[name]} selected={name === result} onPress={() => setPicked(name)} />
                ))}
              </View>
            </Section>
            <View style={styles.buttons}>
              <Button label={t.useStyle} color={shown.accent} onPress={() => finish(result)} />
              <Button label={t.back} color={shown.background} onPress={back} />
            </View>
          </>
        ) : null}
      </ScrollView>
    </Direction>
  );
}

// The questions as stops on a line.
function Steps({ at, count }: { at: number; count: number }) {
  const { look } = useApp();
  return (
    <View style={styles.steps} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.track, { backgroundColor: look.lines[0] }]} />
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          style={[styles.step, { borderColor: look.ink, backgroundColor: i < at ? look.ink : i === at ? look.lines[3] : '#FFFFFF' }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { flexGrow: 1, paddingHorizontal: 24, gap: 28 },
  hello: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  languages: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  buttons: { gap: 8 },
  answers: { gap: 12, flexGrow: 1 },
  answer: { minHeight: 68, justifyContent: 'center', borderWidth: 2, borderRadius: 22, backgroundColor: '#FFFFFF', padding: 18 },
  result: { borderRadius: 28, padding: 24, gap: 12 },
  colors: { flexDirection: 'row', gap: 8 },
  color: { width: 32, height: 32, borderRadius: 16 },
  words: { borderRadius: 18, padding: 14 },
  steps: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 30 },
  track: { position: 'absolute', start: 4, end: 4, height: 9, borderRadius: 5 },
  step: { width: 28, height: 28, borderRadius: 14, borderWidth: 5 },
});

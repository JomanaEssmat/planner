// The app starts here. It loads the font, opens the database, then shows the screens.

import { ReadexPro_400Regular } from '@expo-google-fonts/readex-pro/400Regular';
import { ReadexPro_500Medium } from '@expo-google-fonts/readex-pro/500Medium';
import { ReadexPro_600SemiBold } from '@expo-google-fonts/readex-pro/600SemiBold';
import { useFonts } from 'expo-font';
import { getLocales } from 'expo-localization';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { UndoBar } from '@/components/undo-bar';
import { setUpDatabase } from '@/db/queries';
import { strings } from '@/i18n/strings';
import { AppProvider } from '@/state/app-data';

SplashScreen.preventAutoHideAsync();

const hideSplash = () => SplashScreen.hide();

export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  const [fontsLoaded, fontsFailed] = useFonts({
    ReadexPro_400Regular,
    ReadexPro_500Medium,
    ReadexPro_600SemiBold,
  });
  if (!fontsLoaded && !fontsFailed) return null;

  return (
    <SQLiteProvider databaseName="planner.db" onInit={setUpDatabase}>
      <AppProvider onReady={hideSplash}>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="task" options={{ presentation: 'modal' }} />
          <Stack.Screen name="line" options={{ presentation: 'modal' }} />
          <Stack.Screen name="big-stop" options={{ presentation: 'modal' }} />
          <Stack.Screen name="detour" options={{ presentation: 'modal' }} />
          <Stack.Screen name="habit" options={{ presentation: 'modal' }} />
          <Stack.Screen name="review" options={{ presentation: 'modal' }} />
          <Stack.Screen name="chat" options={{ presentation: 'modal' }} />
        </Stack>
        <UndoBar />
      </AppProvider>
    </SQLiteProvider>
  );
}

// Shown if something breaks, instead of a blank screen.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const t = strings[getLocales()[0]?.languageCode === 'ar' ? 'ar' : 'en'];
  useEffect(hideSplash, []);
  return (
    <View style={styles.problem}>
      <Text style={styles.problemTitle}>{t.problemTitle}</Text>
      <Text style={styles.problemText}>{t.problemText}</Text>
      <Text style={styles.problemText}>{error.message}</Text>
      <Pressable onPress={retry} accessibilityRole="button" style={styles.problemButton}>
        <Text style={styles.problemButtonText}>{t.tryAgain}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  problem: { flex: 1, justifyContent: 'center', padding: 32, gap: 12, backgroundColor: '#F5F6FA' },
  problemTitle: { fontSize: 22, fontWeight: '600', color: '#15162E', textAlign: 'center' },
  problemText: { fontSize: 15, color: '#5C5F78', textAlign: 'center' },
  problemButton: { alignSelf: 'center', padding: 14, paddingHorizontal: 24, borderRadius: 26, backgroundColor: '#2B4CFF' },
  problemButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});

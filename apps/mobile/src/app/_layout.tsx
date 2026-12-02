import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RepositoryProvider } from '@/data/RepositoryProvider';
import { ServicesProvider } from '@/services/ServicesProvider';
import { AppPrefsProvider, usePrefs } from '@/state/AppPrefs';
import { FitAnswersProvider } from '@/state/FitAnswersContext';
import { ThemeProvider, useTheme } from '@/theme';

function Navigator() {
  const t = useTheme();
  return (
    <>
      <StatusBar style={t.name === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.color.bg } }} />
    </>
  );
}

/** Тема: по системе или выбранная в «Ещё → Настройки» (выбор только в памяти). */
function ThemedApp() {
  const { theme } = usePrefs();
  return (
    <ThemeProvider forced={theme === 'system' ? undefined : theme}>
      <RepositoryProvider>
        <ServicesProvider>
          <FitAnswersProvider>
            <Navigator />
          </FitAnswersProvider>
        </ServicesProvider>
      </RepositoryProvider>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  // Шрифты встроены в сборку (без сетевых запросов). Пока грузятся — системный шрифт, а не пустой экран.
  useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Manrope_700Bold, Manrope_800ExtraBold });
  return (
    <SafeAreaProvider>
      {Platform.OS === 'web' ? (
        <Head>
          {/* Веб-приложение не индексируется: SEO остаётся за сайтом агентства. */}
          <meta name="robots" content="noindex" />
        </Head>
      ) : null}
      <AppPrefsProvider>
        <ThemedApp />
      </AppPrefsProvider>
    </SafeAreaProvider>
  );
}

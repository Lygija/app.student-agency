import { isPublicShell } from '@/config/public-shell';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Manrope_800ExtraBold } from '@expo-google-fonts/manrope/800ExtraBold';
import { Stack } from 'expo-router';
import Head from 'expo-router/head';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RepositoryProvider } from '@/data/RepositoryProvider';
import { ServicesProvider } from '@/services/ServicesProvider';
import { PublicAuthProvider } from '@/services/PublicAuthProvider';
import { DirectCallShell } from '@/ui/direct-call-shell';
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
      {isPublicShell ? <PublicAuthProvider><DirectCallShell><Navigator /></DirectCallShell></PublicAuthProvider> : <RepositoryProvider>
        <ServicesProvider>
          <FitAnswersProvider>
            <Navigator />
          </FitAnswersProvider>
        </ServicesProvider>
      </RepositoryProvider>}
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

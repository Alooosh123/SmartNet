import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { configureApi, fontFiles, matchLayoutDirection, setupLanguage, ThemeProvider, ToastProvider, useScheme, useTheme } from '@/asaas-mobile';
import { config } from '@/lib/config';

// Before anything is drawn: the languages this app offers (['ar'] for an Arabic-only app),
// the API, and the layout direction, which may restart the JavaScript once.
setupLanguage({ languages: ['ar', 'en'] });
configureApi({ baseUrl: config.apiBase, onSignedOut: () => router.replace('/') });
const restarting = matchLayoutDirection();
SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [loaded, failed] = useFonts(fontFiles);
  useEffect(() => {
    if (loaded || failed) SplashScreen.hideAsync().catch(() => undefined);
  }, [loaded, failed]);
  if (restarting || (!loaded && !failed)) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <Shell />
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Shell() {
  const t = useTheme();
  const { scheme } = useScheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }} />
    </>
  );
}

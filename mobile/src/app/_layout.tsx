import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { FloatingVoiceButton } from '@/components/floating-voice-button';
import { SangathLanguageProvider } from '@/contexts/language-context';
import { ComplaintProvider } from '@/features/complaints/context';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const colorScheme = useColorScheme();
  return (
    <SangathLanguageProvider>
      <ComplaintProvider>
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AppTabs />
          <FloatingVoiceButton />
        </ThemeProvider>
      </ComplaintProvider>
    </SangathLanguageProvider>
  );
}

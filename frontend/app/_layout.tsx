import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../src/contexts/AuthContext';
import { ThemeProvider, useTheme } from '../src/contexts/ThemeContext';
import { PrefetchProvider } from '../src/contexts/PrefetchContext';

function AppContent() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="dm" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="subscription" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="post-detail" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="foodie-feed" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="recommendations" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="events" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="quests" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="ai-chat" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="taste-dna" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="food-mood" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="discover" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="communities" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="messages" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="myfoodlist" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="public-profile" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PrefetchProvider>
          <AppContent />
        </PrefetchProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

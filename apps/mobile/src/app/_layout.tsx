import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: '#0F172A' },
          headerTintColor: '#FFFFFF',
          headerTitleStyle: { fontWeight: '700', color: '#FFFFFF' },
          contentStyle: { backgroundColor: '#0F172A' },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ title: 'PricePulse' }} />
        <Stack.Screen name="archive" options={{ title: 'Archive' }} />
        <Stack.Screen
          name="onboarding"
          options={{ title: 'Welcome', presentation: 'modal' }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}

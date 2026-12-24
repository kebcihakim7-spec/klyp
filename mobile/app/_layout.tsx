import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Slot } from 'expo-router';
import { KlypProvider, useKlyp } from '../src/context/KlypContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { AppOverlays } from '../src/components/AppOverlays';

function ThemedRoot() {
  const { state } = useKlyp();
  return (
    <ThemeProvider mode={state.themeMode}>
      <Slot />
      <AppOverlays />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KlypProvider>
          <ThemedRoot />
        </KlypProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

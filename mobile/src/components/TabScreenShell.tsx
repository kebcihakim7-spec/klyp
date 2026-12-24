import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useKlyp } from '../context/KlypContext';
import { useTheme } from '../context/ThemeContext';
import { ScreenBackground } from './LiquidGlass';
import { TopNav } from './TopNav';

export function TabScreenShell({ children }: { children: React.ReactNode }) {
  const { ready, activeScreen } = useKlyp();
  const { colors, isDark } = useTheme();

  if (!ready) {
    return (
      <View style={[styles.boot, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.blue} />
      </View>
    );
  }

  return (
    <ScreenBackground>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View collapsable={false} style={styles.main}>
        {children}
      </View>
      <TopNav activeScreen={activeScreen} />
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1, minHeight: 0 },
});

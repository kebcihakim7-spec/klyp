import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { colorsFor, ResolvedTheme, ThemeColors } from '../theme';
import { ThemeMode } from '../types';

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  colors: ThemeColors;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'system',
  resolved: 'light',
  colors: colorsFor('light'),
  isDark: false,
});

export function ThemeProvider({
  mode,
  children,
}: {
  mode: ThemeMode;
  children: React.ReactNode;
}) {
  const system = useColorScheme();
  const value = useMemo<ThemeContextValue>(() => {
    const resolved: ResolvedTheme =
      mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
    return {
      mode,
      resolved,
      colors: colorsFor(resolved),
      isDark: resolved === 'dark',
    };
  }, [mode, system]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

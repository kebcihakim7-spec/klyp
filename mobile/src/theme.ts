export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  bg: string;
  bgMid: string;
  bgEnd: string;
  text: string;
  textMuted: string;
  textSoft: string;
  blue: string;
  green: string;
  red: string;
  pink: string;
  glassBorder: string;
  glassFill: string;
  sheet: string;
  overlay: string;
  card: string;
  track: string;
}

export const LIGHT: ThemeColors = {
  bg: '#f4f8ff',
  bgMid: '#eef5ff',
  bgEnd: '#e4efff',
  text: '#0f172a',
  textMuted: '#475569',
  textSoft: '#64748b',
  blue: '#007AFF',
  green: '#34C759',
  red: '#FF3B30',
  pink: '#FF2D55',
  glassBorder: 'rgba(255,255,255,0.74)',
  glassFill: 'rgba(255,255,255,0.08)',
  sheet: 'rgba(248,252,255,0.72)',
  overlay: 'rgba(15,23,42,0.28)',
  card: 'rgba(255,255,255,0.18)',
  track: 'rgba(15,23,42,0.08)',
};

export const DARK: ThemeColors = {
  bg: '#091020',
  bgMid: '#0d172b',
  bgEnd: '#111f39',
  text: '#f1f5f9',
  textMuted: '#94a3b8',
  textSoft: '#94a3b8',
  blue: '#0a84ff',
  green: '#30d158',
  red: '#ff453a',
  pink: '#ff375f',
  glassBorder: 'rgba(255,255,255,0.25)',
  glassFill: 'rgba(255,255,255,0.06)',
  sheet: 'rgba(19,29,49,0.80)',
  overlay: 'rgba(0,0,0,0.45)',
  card: 'rgba(255,255,255,0.08)',
  track: 'rgba(255,255,255,0.12)',
};

export function colorsFor(theme: ResolvedTheme): ThemeColors {
  return theme === 'dark' ? DARK : LIGHT;
}

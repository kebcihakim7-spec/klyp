import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const HEADER_ROW_HEIGHT = 64;

export function useTabChrome() {
  const insets = useSafeAreaInsets();
  const headerHeight = Math.max(insets.top, Platform.OS === 'web' ? 8 : 0) + HEADER_ROW_HEIGHT;
  const tabBarHeight =
    Platform.OS === 'web'
      ? 56 + Math.max(insets.bottom, 8)
      : Platform.OS === 'ios'
        ? Math.max(insets.bottom, 8) + 52
        : 56;

  return { insets, headerHeight, tabBarHeight };
}

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenId } from '../types';
import { useTheme } from '../context/ThemeContext';
import { KlypWordmark } from './KlypLogo';
import { HEADER_ROW_HEIGHT } from './tabChrome';

const SECTION_LABELS: Partial<Record<ScreenId, string>> = {
  trash: 'Corbeille',
  summary: 'Bilan',
  settings: 'Réglages',
};

export function TopNav({ activeScreen }: { activeScreen: ScreenId }) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const sectionLabel = SECTION_LABELS[activeScreen];

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.row}>
        <KlypWordmark />
        {sectionLabel ? (
          <Text style={[styles.section, { color: colors.text }]}>{sectionLabel}</Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  row: {
    height: HEADER_ROW_HEIGHT,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  section: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
});

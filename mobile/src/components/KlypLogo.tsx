import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Polygon,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { useTheme } from '../context/ThemeContext';

export function KlypLogo({ size = 52 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <Svg width={size} height={size} viewBox="6 8 78 80" fill="none">
      <Defs>
        <LinearGradient id={`${uid}-stem`} x1="8" y1="10" x2="27" y2="86" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#6EE7B7" />
          <Stop offset="46%" stopColor="#10B981" />
          <Stop offset="100%" stopColor="#047857" />
        </LinearGradient>
        <LinearGradient id={`${uid}-upper`} x1="30" y1="62" x2="82" y2="10" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#0284C7" />
          <Stop offset="50%" stopColor="#0EA5E9" />
          <Stop offset="100%" stopColor="#7DD3FC" />
        </LinearGradient>
        <LinearGradient id={`${uid}-lower`} x1="36" y1="50" x2="82" y2="86" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#F9A8D4" />
          <Stop offset="48%" stopColor="#EC4899" />
          <Stop offset="100%" stopColor="#BE185D" />
        </LinearGradient>
        <LinearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="rgba(255,255,255,0.45)" />
          <Stop offset="55%" stopColor="rgba(255,255,255,0)" />
        </LinearGradient>
      </Defs>
      <Polygon points="8,10 27,10 27,86 8,86" fill={`url(#${uid}-stem)`} />
      <Polygon points="8,10 27,10 27,32 8,51" fill={`url(#${uid}-sheen)`} />
      <Polygon points="30,42 62,10 82,10 30,62" fill={`url(#${uid}-upper)`} />
      <Polygon points="30,42 62,10 72,10 30,52" fill={`url(#${uid}-sheen)`} />
      <Polygon points="46,50 82,86 62,86 36,60" fill={`url(#${uid}-lower)`} />
      <Polygon points="46,50 64,68 54,68 36,60" fill={`url(#${uid}-sheen)`} />
    </Svg>
  );
}

export function KlypPlayTriangle({ size = 34 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <Svg width={Math.round(size * 0.92)} height={size} viewBox="3 2 42 48" fill="none">
      <Defs>
        <LinearGradient id={`${uid}-t1`} x1="4" y1="2" x2="24" y2="26" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#7DD3FC" />
          <Stop offset="100%" stopColor="#0284C7" />
        </LinearGradient>
        <LinearGradient id={`${uid}-t2`} x1="24" y1="14" x2="44" y2="38" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#60A5FA" />
          <Stop offset="100%" stopColor="#1D4ED8" />
        </LinearGradient>
        <LinearGradient id={`${uid}-t3`} x1="4" y1="26" x2="24" y2="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#3B82F6" />
          <Stop offset="100%" stopColor="#1E3A8A" />
        </LinearGradient>
        <LinearGradient id={`${uid}-t4`} x1="6" y1="26" x2="24" y2="16" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#E0F2FE" />
          <Stop offset="100%" stopColor="#38BDF8" />
        </LinearGradient>
      </Defs>
      <Polygon points="5.5,4.6 22,14.5 5.5,24.4" fill={`url(#${uid}-t1)`} />
      <Polygon points="26,16.8 41.8,26 26,35.2" fill={`url(#${uid}-t2)`} />
      <Polygon points="5.5,27.6 22,37.5 5.5,47.4" fill={`url(#${uid}-t3)`} />
      <Polygon points="23.2,17.1 23.2,34.9 7.8,26" fill={`url(#${uid}-t4)`} />
    </Svg>
  );
}

export function KlypWordmark() {
  const { isDark } = useTheme();
  const uid = useId().replace(/:/g, '');
  const stops = isDark
    ? (['#f8fafc', '#bae6fd', '#38bdf8'] as const)
    : (['#0b1224', '#0f3a6d', '#0284c7'] as const);

  return (
    <View style={styles.lockup} accessibilityLabel="Klyp">
      <KlypLogo size={52} />
      <Svg width={78} height={48} style={styles.word}>
        <Defs>
          <LinearGradient id={`${uid}-lyp`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={stops[0]} />
            <Stop offset="52%" stopColor={stops[1]} />
            <Stop offset="100%" stopColor={stops[2]} />
          </LinearGradient>
        </Defs>
        <SvgText
          fill={`url(#${uid}-lyp)`}
          fontSize="42"
          fontWeight="800"
          letterSpacing={-1.8}
          x="0"
          y="38"
        >
          lyp
        </SvgText>
      </Svg>
      <View style={styles.triangle}>
        <KlypPlayTriangle size={34} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  lockup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  word: {
    marginLeft: -2,
  },
  triangle: {
    marginLeft: 8,
    transform: [{ translateY: 1 }],
  },
});

import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

interface LiquidGlassProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  variant?: 'bubble' | 'card' | 'sheet';
}

export function LiquidGlass({
  children,
  style,
  intensity,
  variant = 'bubble',
}: LiquidGlassProps) {
  const { isDark, colors } = useTheme();
  const blur = intensity ?? (variant === 'sheet' ? 48 : 28);
  const fill =
    variant === 'sheet'
      ? isDark
        ? (['rgba(19,29,49,0.80)', 'rgba(11,18,33,0.74)'] as const)
        : (['rgba(248,252,255,0.72)', 'rgba(232,242,252,0.62)'] as const)
      : variant === 'card'
        ? isDark
          ? (['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.03)'] as const)
          : (['rgba(255,255,255,0.14)', 'rgba(255,255,255,0.05)'] as const)
        : isDark
          ? (['rgba(255,255,255,0.11)', 'rgba(255,255,255,0.03)'] as const)
          : (['rgba(255,255,255,0.11)', 'rgba(255,255,255,0.035)'] as const);

  return (
    <BlurView
      intensity={blur}
      tint={isDark ? 'dark' : 'light'}
      style={[
        styles.base,
        variant === 'sheet' ? styles.sheetShadow : styles.bubbleShadow,
        {
          borderColor:
            variant === 'sheet'
              ? isDark
                ? 'rgba(255,255,255,0.18)'
                : 'rgba(255,255,255,0.74)'
              : colors.glassBorder,
          shadowColor: isDark ? '#000' : '#2563eb',
        },
        style,
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[...fill]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          styles.sheen,
          { backgroundColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.55)' },
        ]}
      />
      {children}
    </BlurView>
  );
}

interface GlassButtonProps {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function GlassButton({
  children,
  onPress,
  disabled,
  style,
  accessibilityLabel,
}: GlassButtonProps) {
  const flat = StyleSheet.flatten(style) ?? {};
  const layout = {
    width: flat.width,
    height: flat.height,
    maxWidth: flat.maxWidth,
    minHeight: flat.minHeight,
    flex: flat.flex,
    alignSelf: flat.alignSelf,
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        layout,
        {
          opacity: disabled ? 0.4 : 1,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
      ]}
    >
      <LiquidGlass
        style={[
          style,
          layout.width != null || layout.height != null ? styles.buttonFill : null,
        ]}
      >
        {children}
      </LiquidGlass>
    </Pressable>
  );
}

function Orb({
  size,
  colors,
  borderColor,
  style,
}: {
  size: number;
  colors: readonly [string, string, ...string[]];
  borderColor: string;
  style: ViewStyle;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor,
        },
        style,
      ]}
    >
      <LinearGradient
        colors={[...colors]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.orbHighlight} />
    </View>
  );
}

export function ScreenBackground({ children }: { children: React.ReactNode }) {
  const { colors, isDark } = useTheme();
  return (
    <View style={[styles.screen, { backgroundColor: colors.bg }]}>
      <LinearGradient
        pointerEvents="none"
        colors={isDark ? ['#091020', '#0d172b', '#111f39'] : ['#f8fbff', '#eef5ff', '#e4efff']}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.auroraGlowA} />
      <View pointerEvents="none" style={styles.auroraGlowB} />

      <Orb
        size={146}
        colors={
          isDark
            ? ['rgba(167,139,250,0.46)', 'rgba(124,58,237,0.36)', 'rgba(76,29,149,0.34)']
            : ['#c4b5fd', '#8b5cf6', '#6d28d9']
        }
        borderColor={isDark ? 'rgba(216,180,254,0.20)' : 'rgba(255,255,255,0.42)'}
        style={styles.orbTlMain}
      />
      <Orb
        size={54}
        colors={
          isDark
            ? ['rgba(221,214,254,0.28)', 'rgba(139,92,246,0.16)']
            : ['rgba(233,213,255,0.78)', 'rgba(196,181,253,0.52)']
        }
        borderColor={isDark ? 'rgba(216,180,254,0.14)' : 'rgba(255,255,255,0.48)'}
        style={styles.orbTlMist}
      />
      <Orb
        size={72}
        colors={
          isDark
            ? ['rgba(196,181,253,0.38)', 'rgba(139,92,246,0.28)', 'rgba(91,33,182,0.24)']
            : ['#ddd6fe', '#a78bfa', '#7c3aed']
        }
        borderColor={isDark ? 'rgba(216,180,254,0.18)' : 'rgba(255,255,255,0.45)'}
        style={styles.orbTlSub}
      />
      <Orb
        size={68}
        colors={
          isDark
            ? ['rgba(196,181,253,0.38)', 'rgba(139,92,246,0.28)', 'rgba(91,33,182,0.24)']
            : ['#ddd6fe', '#a78bfa', '#7c3aed']
        }
        borderColor={isDark ? 'rgba(216,180,254,0.18)' : 'rgba(255,255,255,0.45)'}
        style={styles.orbBrSub}
      />
      <Orb
        size={164}
        colors={
          isDark
            ? ['rgba(167,139,250,0.46)', 'rgba(124,58,237,0.36)', 'rgba(76,29,149,0.34)']
            : ['#c4b5fd', '#8b5cf6', '#6d28d9']
        }
        borderColor={isDark ? 'rgba(216,180,254,0.20)' : 'rgba(255,255,255,0.42)'}
        style={styles.orbBrMain}
      />
      {children}
    </View>
  );
}

export function fitMediaSize(
  maxW: number,
  maxH: number,
  width?: number,
  height?: number
): { width: number; height: number } {
  const ratio = width && height && height > 0 ? width / height : 3 / 4;
  let w = Math.max(1, maxW);
  let h = w / ratio;
  if (h > maxH) {
    h = Math.max(1, maxH);
    w = h * ratio;
  }
  return { width: w, height: h };
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    borderWidth: 0.95,
  },
  buttonFill: {
    width: '100%',
    height: '100%',
  },
  bubbleShadow: {
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
  sheetShadow: {
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.22,
    shadowRadius: 28,
    elevation: 12,
  },
  sheen: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1.2,
    borderRadius: 1,
    opacity: 0.9,
  },
  screen: {
    flex: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  auroraGlowA: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: 'rgba(44,102,198,0.10)',
  },
  auroraGlowB: {
    position: 'absolute',
    top: '48%',
    left: -50,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(28,62,122,0.10)',
  },
  orb: {
    position: 'absolute',
    overflow: 'hidden',
    borderWidth: 1,
    shadowColor: '#6d28d9',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 4,
  },
  orbHighlight: {
    position: 'absolute',
    top: 6,
    left: 10,
    width: '42%',
    height: '28%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  orbTlMain: {
    top: -42,
    left: -44,
  },
  orbTlMist: {
    top: 6,
    left: 86,
  },
  orbTlSub: {
    top: 94,
    left: -22,
  },
  orbBrSub: {
    bottom: 126,
    right: -18,
  },
  orbBrMain: {
    bottom: -38,
    right: -38,
  },
});

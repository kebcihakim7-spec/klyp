import React, { useEffect } from 'react';
import { Easing, StyleSheet, Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

interface LiquidProgressOrbProps {
  label: string;
  value: string;
  progress: number;
  size: number;
  textColor: string;
  mutedColor: string;
  trackColor: string;
  fillColor: string;
}

export function LiquidProgressOrb({
  label,
  value,
  progress,
  size,
  textColor,
  mutedColor,
  trackColor,
  fillColor,
}: LiquidProgressOrbProps) {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const fillProgress = useSharedValue(0);
  const waveX = useSharedValue(0);

  useEffect(() => {
    fillProgress.value = withTiming(clampedProgress, {
      duration: 700,
      easing: Easing.out(Easing.cubic),
    });
  }, [clampedProgress, fillProgress]);

  useEffect(() => {
    waveX.value = withRepeat(
      withTiming(-size, { duration: 2400, easing: Easing.linear }),
      -1,
      false
    );
  }, [size, waveX]);

  const fillStyle = useAnimatedStyle(() => ({
    height: `${fillProgress.value * 100}%`,
  }));

  const waveStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: waveX.value }],
  }));

  return (
    <View
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: trackColor,
          borderColor: 'rgba(255,255,255,0.32)',
        },
      ]}
    >
      <Animated.View style={[styles.fill, { backgroundColor: fillColor }, fillStyle]}>
        <Animated.View
          style={[
            styles.wave,
            {
              width: size * 1.8,
              height: Math.max(8, size * 0.12),
              left: -size * 0.4,
              top: -Math.max(4, size * 0.04),
              backgroundColor: 'rgba(255,255,255,0.34)',
            },
            waveStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.wave,
            {
              width: size * 1.8,
              height: Math.max(7, size * 0.1),
              left: -size * 0.25,
              top: -Math.max(2, size * 0.02),
              backgroundColor: 'rgba(255,255,255,0.2)',
            },
            waveStyle,
          ]}
        />
      </Animated.View>
      <View pointerEvents="none" style={styles.sheen} />
      <View pointerEvents="none" style={styles.labelWrap}>
        <Text style={[styles.label, { color: textColor }]} numberOfLines={1}>
          {label}
        </Text>
        <Text style={[styles.value, { color: mutedColor }]} numberOfLines={1}>
          {value}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    overflow: 'hidden',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'visible',
  },
  wave: {
    position: 'absolute',
    borderRadius: 999,
  },
  sheen: {
    ...StyleSheet.absoluteFill,
    borderRadius: 999,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  labelWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  label: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  value: {
    marginTop: 2,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
});

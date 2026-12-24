import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowUp } from 'lucide-react-native';
import { useTheme } from '../context/ThemeContext';

export function HomeIllustration() {
  const { isDark } = useTheme();
  const card = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.86)';
  const cardEdge = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.95)';
  const line = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,23,42,0.16)';
  const lineSoft = isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.10)';

  return (
    <View
      style={styles.stage}
      accessibilityRole="image"
      accessibilityLabel="Illustration du tri par glissement"
    >
      <View style={styles.composition}>
      <View style={[styles.shadow, { backgroundColor: isDark ? 'rgba(0,0,0,0.28)' : 'rgba(15,23,42,0.10)' }]} />

      <View
        style={[
          styles.sideCard,
          styles.leftCard,
          {
            backgroundColor: isDark ? 'rgba(255,59,48,0.22)' : 'rgba(255,59,48,0.16)',
            borderColor: 'rgba(255,59,48,0.35)',
          },
        ]}
      >
        <ArrowUp size={28} color="#FF3B30" strokeWidth={2.6} />
      </View>

      <View
        style={[
          styles.sideCard,
          styles.rightCard,
          {
            backgroundColor: isDark ? 'rgba(52,199,89,0.22)' : 'rgba(52,199,89,0.16)',
            borderColor: 'rgba(52,199,89,0.38)',
          },
        ]}
      >
        <ArrowUp size={28} color="#34C759" strokeWidth={2.6} />
      </View>

      <View style={[styles.photoCard, { backgroundColor: card, borderColor: cardEdge }]}>
        <LinearGradient
          colors={isDark ? ['#1d4ed8', '#312e81'] : ['#7dd3fc', '#c4b5fd']}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.photo}
        >
          <View style={[styles.sun, { backgroundColor: isDark ? '#fde68a' : '#fef3c7' }]} />
          <View style={[styles.hill, { backgroundColor: isDark ? '#0f766e' : '#34d399' }]} />
          <View style={[styles.hillFront, { backgroundColor: isDark ? '#115e59' : '#059669' }]} />
        </LinearGradient>
        <View style={[styles.caption, { backgroundColor: line }]} />
        <View style={[styles.captionShort, { backgroundColor: lineSoft }]} />
      </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: '100%',
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composition: {
    width: 320,
    height: 168,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shadow: {
    position: 'absolute',
    bottom: 10,
    width: 184,
    height: 16,
    borderRadius: 999,
  },
  sideCard: {
    position: 'absolute',
    width: 92,
    height: 124,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftCard: {
    left: 28,
    transform: [{ rotate: '-16deg' }],
  },
  rightCard: {
    right: 28,
    transform: [{ rotate: '16deg' }],
  },
  photoCard: {
    width: 128,
    height: 158,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 8,
  },
  photo: {
    width: 104,
    height: 104,
    borderRadius: 16,
    overflow: 'hidden',
  },
  sun: {
    position: 'absolute',
    top: 14,
    right: 16,
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  hill: {
    position: 'absolute',
    left: -8,
    right: -8,
    bottom: 18,
    height: 48,
    borderTopLeftRadius: 40,
    borderTopRightRadius: 52,
  },
  hillFront: {
    position: 'absolute',
    left: -10,
    right: -10,
    bottom: -6,
    height: 36,
    borderTopLeftRadius: 46,
    borderTopRightRadius: 36,
  },
  caption: {
    width: 54,
    height: 7,
    borderRadius: 4,
  },
  captionShort: {
    width: 34,
    height: 6,
    borderRadius: 3,
  },
});

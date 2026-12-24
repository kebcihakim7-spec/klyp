import React from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Images, ShieldCheck } from 'lucide-react-native';
import { formatBytes } from '../types';
import { useKlyp } from '../context/KlypContext';
import { useTheme } from '../context/ThemeContext';
import { GlassButton, LiquidGlass } from '../components/LiquidGlass';
import { HomeIllustration } from '../components/HomeIllustration';
import { useTabChrome } from '../components/tabChrome';

export function HomeScreen() {
  const { colors, isDark } = useTheme();
  const {
    loadingLibrary,
    permissionGranted,
    remainingMedia,
    scopedMedia,
    processedCount,
    keptCount,
    trashMedia,
    trashBytes,
    media,
    requestAccess,
  } = useKlyp();
  const { headerHeight, tabBarHeight } = useTabChrome();
  const contentPad = { paddingTop: headerHeight, paddingBottom: tabBarHeight + 12 };

  const isFinished = scopedMedia.length > 0 && processedCount >= scopedMedia.length;
  const isStarted = processedCount > 0 && processedCount < scopedMedia.length;
  const progress = scopedMedia.length > 0 ? Math.min(1, processedCount / scopedMedia.length) : 0;

  if (!permissionGranted) {
    return (
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.welcome, contentPad]}
        contentInsetAdjustmentBehavior="never"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcomeHead}>
          <Text style={[styles.kicker, { color: colors.blue }]}>TRI DE GALERIE</Text>
          <Text style={[styles.welcomeTitle, { color: colors.text }]}>
            Un glissement.{'\n'}Une décision.
          </Text>
          <Text style={[styles.welcomeSub, { color: colors.textMuted }]}>
            Klyp affiche tes photos et vidéos directement depuis l’iPhone, sans import.
          </Text>
        </View>

        <HomeIllustration />

        <View style={styles.gestureRow}>
          <LiquidGlass variant="card" style={styles.gestureCard}>
            <View style={[styles.gestureBadge, { backgroundColor: 'rgba(255,59,48,0.14)' }]}>
              <Text style={[styles.gestureArrow, { color: colors.red }]}>←</Text>
            </View>
            <Text style={[styles.gestureTitle, { color: colors.text }]}>Gauche</Text>
            <Text style={[styles.gestureDetail, { color: colors.textMuted }]}>Vers la corbeille</Text>
          </LiquidGlass>
          <LiquidGlass variant="card" style={styles.gestureCard}>
            <View style={[styles.gestureBadge, { backgroundColor: 'rgba(52,199,89,0.16)' }]}>
              <Text style={[styles.gestureArrow, { color: colors.green }]}>→</Text>
            </View>
            <Text style={[styles.gestureTitle, { color: colors.text }]}>Droite</Text>
            <Text style={[styles.gestureDetail, { color: colors.textMuted }]}>Photo conservée</Text>
          </LiquidGlass>
        </View>

        <GlassButton onPress={() => void requestAccess()} style={styles.cta}>
          <Images size={20} color={colors.blue} strokeWidth={2} />
          <Text style={[styles.ctaLabel, { color: colors.text }]}>Autoriser Photos</Text>
        </GlassButton>

        <View style={styles.welcomeFoot}>
          <View style={styles.privacy}>
            <ShieldCheck size={16} color={colors.green} strokeWidth={2.1} />
            <Text style={[styles.privacyText, { color: colors.textMuted }]}>
              Tout reste sur cet iPhone
            </Text>
          </View>
        </View>
      </ScrollView>
    );
  }

  if (loadingLibrary && remainingMedia.length === 0 && scopedMedia.length === 0) {
    return (
      <View style={[styles.loading, contentPad]}>
        <ActivityIndicator color={colors.blue} size="large" />
        <Text style={{ color: colors.textMuted, marginTop: 12 }}>Ouverture de la galerie…</Text>
      </View>
    );
  }

  if (media.length === 0 && scopedMedia.length === 0) {
    return (
      <View style={[styles.loading, contentPad]}>
        <LiquidGlass variant="card" style={styles.emptyCard}>
          <Images size={28} color={colors.blue} strokeWidth={1.9} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Galerie vide</Text>
          <Text style={[styles.emptySub, { color: colors.textMuted }]}>
            Aucune photo ni vidéo n’est disponible pour le tri.
          </Text>
        </LiquidGlass>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[styles.wrap, contentPad]}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
    >
      <HomeIllustration />
      <View style={styles.session}>
        <View>
          <Text style={[styles.sessionKicker, { color: colors.textMuted }]}>
            {isFinished ? 'SESSION TERMINÉE' : isStarted ? 'TRI EN COURS' : 'PRÊT À TRIER'}
          </Text>
          <Text style={[styles.sessionTitle, { color: colors.text }]}>
            {isFinished ? 'Galerie triée' : 'Ta session de tri'}
          </Text>
        </View>

        <Text style={[styles.sessionCount, { color: colors.blue }]}>{remainingMedia.length}</Text>
        <Text style={[styles.sessionCountLabel, { color: colors.textMuted }]}>
          {remainingMedia.length > 1 ? 'médias encore à trier' : 'média encore à trier'}
        </Text>

        <View style={[styles.track, { backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : colors.track }]}>
          <View style={[styles.fill, { width: `${Math.round(progress * 100)}%`, backgroundColor: colors.blue }]} />
        </View>
        <Text style={[styles.sessionMetaText, { color: colors.textMuted }]}>
          {processedCount} / {scopedMedia.length} triés
        </Text>
      </View>

      <View style={styles.statsRow}>
        <LiquidGlass variant="card" style={styles.statCard}>
          <Text style={[styles.statValue, { color: colors.green }]}>{keptCount}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Conservées</Text>
        </LiquidGlass>
        <LiquidGlass variant="card" style={styles.statCard}>
          <Text style={[styles.statValue, { color: colors.red }]}>{trashMedia.length}</Text>
          <Text style={[styles.statLabel, { color: colors.textMuted }]}>Corbeille</Text>
        </LiquidGlass>
      </View>

      {trashBytes > 0 ? (
        <LiquidGlass variant="card" style={styles.bytesCard}>
          <Text style={[styles.bytesLabel, { color: colors.textMuted }]}>En attente dans la corbeille</Text>
          <Text style={[styles.bytesValue, { color: colors.text }]}>{formatBytes(trashBytes)}</Text>
        </LiquidGlass>
      ) : null}

      <LiquidGlass variant="card" style={styles.helpCard}>
        <Text style={[styles.helpTitle, { color: colors.text }]}>Comment trier</Text>
        <Text style={[styles.helpLine, { color: colors.textMuted }]}>
          Ouvre l’onglet Trier, puis glisse à gauche pour jeter ou à droite pour garder.
        </Text>
      </LiquidGlass>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minHeight: 0,
  },
  wrap: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  welcome: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 2,
    paddingBottom: 12,
    gap: 10,
  },
  welcomeHead: {
    gap: 10,
  },
  kicker: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  welcomeTitle: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.8,
  },
  welcomeSub: {
    fontSize: 15.5,
    lineHeight: 22,
    fontWeight: '500',
    maxWidth: 340,
  },
  gestureRow: {
    flexDirection: 'row',
    gap: 12,
  },
  gestureCard: {
    flex: 1,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 4,
  },
  gestureBadge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gestureArrow: {
    fontSize: 22,
    fontWeight: '700',
  },
  gestureTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  gestureDetail: {
    fontSize: 13,
    fontWeight: '500',
  },
  cta: {
    minHeight: 52,
    borderRadius: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 18,
  },
  ctaLabel: {
    fontSize: 17,
    fontWeight: '700',
  },
  welcomeFoot: {
    alignItems: 'center',
    gap: 12,
  },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  privacyText: {
    fontSize: 13,
    fontWeight: '600',
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 16,
  },
  emptyCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  session: {
    gap: 8,
    paddingTop: 4,
  },
  sessionKicker: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  sessionTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginTop: 2,
  },
  sessionCount: {
    fontSize: 48,
    fontWeight: '700',
    letterSpacing: -1.2,
    marginTop: 8,
  },
  sessionCountLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  track: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 6,
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  sessionMetaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 14,
    gap: 4,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  bytesCard: {
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 4,
  },
  bytesLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  bytesValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  helpCard: {
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 16,
    gap: 6,
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  helpLine: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
});

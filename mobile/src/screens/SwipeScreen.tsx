import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import {
  Check,
  CheckCircle2,
  Dices,
  FolderOpen,
  Heart,
  Images,
  RotateCcw,
  ThumbsUp,
  Trash2,
  Undo2,
  X,
} from 'lucide-react-native';
import { Decision, FAVORITES_ALBUM_NAME, MediaItem, formatDateShortFr, formatTimeFr } from '../types';
import { useKlyp } from '../context/KlypContext';
import { useTheme } from '../context/ThemeContext';
import { fitMediaSize, GlassButton, LiquidGlass } from '../components/LiquidGlass';
import { MediaView } from '../components/MediaView';
import { AlbumSheet } from '../components/AlbumSheet';
import { useTabChrome } from '../components/tabChrome';

const SWIPE_THRESHOLD = 56;
const SWIPE_VELOCITY = 720;

function LiquidGauge({
  trashCount,
  batchLimit,
  onPress,
}: {
  trashCount: number;
  batchLimit: number;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const fillRatio = batchLimit > 0 ? Math.min(1, trashCount / batchLimit) : 0;
  const fillPct = Math.round(fillRatio * 100);
  const targetFill = trashCount === 0 ? 0 : Math.max(20, fillPct);
  const limitReached = trashCount >= batchLimit && batchLimit > 0;
  const liquidColor =
    fillRatio >= 0.85 ? 'rgba(255,59,48,0.86)' : fillRatio >= 0.5 ? 'rgba(255,149,0,0.84)' : 'rgba(52,199,89,0.8)';
  const waveColor =
    fillRatio >= 0.85 ? 'rgba(255,59,48,0.56)' : fillRatio >= 0.5 ? 'rgba(255,149,0,0.52)' : 'rgba(52,199,89,0.48)';
  const waveX = useSharedValue(0);
  const fillHeight = useSharedValue(0);
  const gaugeSize = useSharedValue(44);
  const pulse = useSharedValue(1);

  useEffect(() => {
    waveX.value = 0;
    waveX.value = withRepeat(
      withTiming(-44, { duration: 3400, easing: Easing.linear }),
      -1,
      false
    );
  }, [waveX]);

  useEffect(() => {
    fillHeight.value = withTiming(targetFill, {
      duration: 500,
      easing: Easing.out(Easing.cubic),
    });
  }, [fillHeight, targetFill]);

  useEffect(() => {
    if (limitReached) {
      pulse.value = withRepeat(
        withTiming(1.045, { duration: 950, easing: Easing.inOut(Easing.ease) }),
        -1,
        true
      );
    } else {
      pulse.value = withTiming(1, { duration: 220 });
    }
  }, [limitReached, pulse]);

  const waveStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: waveX.value }],
  }));
  const fillStyle = useAnimatedStyle(() => ({
    height: (fillHeight.value / 100) * gaugeSize.value,
  }));
  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      style={styles.round44}
      accessibilityRole="button"
      accessibilityLabel={`Ouvrir la corbeille (${trashCount} sur ${batchLimit})`}
      onLayout={(event) => {
        const size = event.nativeEvent.layout.height;
        if (size > 0) gaugeSize.value = size;
      }}
    >
      <Animated.View style={pulseStyle}>
        <LiquidGlass style={styles.gauge}>
          <Animated.View style={[styles.gaugeFill, { backgroundColor: liquidColor }, fillStyle]}>
            {trashCount > 0 && fillPct < 100 ? (
              <Animated.View pointerEvents="none" style={[styles.wave, waveStyle]}>
                <Svg width={88} height={9} viewBox="0 0 200 18" preserveAspectRatio="none">
                  <Path
                    d="M0,9 C25,0 50,18 75,9 C100,0 125,18 150,9 C175,0 200,18 200,9 L200,18 L0,18 Z"
                    fill={waveColor}
                  />
                  <Path
                    d="M0,11 C25,3 50,18 75,11 C100,3 125,18 150,11 C175,3 200,18 200,11 L200,18 L0,18 Z"
                    fill={liquidColor}
                  />
                </Svg>
              </Animated.View>
            ) : null}
          </Animated.View>
          <View pointerEvents="none" style={styles.gaugeSheen} />
          <View pointerEvents="none" style={styles.gaugeIcon}>
            <Trash2 size={19} color={fillPct >= 50 ? '#fff' : colors.text} strokeWidth={1.95} />
          </View>
        </LiquidGlass>
      </Animated.View>
    </Pressable>
  );
}

interface LeavingCard {
  item: MediaItem;
  decision: Decision;
  startX: number;
  startY: number;
  velocityX: number;
  fromButton: boolean;
}

function flyDuration(distance: number, velocityX: number) {
  'worklet';
  const speed = Math.max(Math.abs(velocityX), 2200);
  return Math.min(220, Math.max(120, (distance / speed) * 1000));
}

function shouldCommitSwipe(translationX: number, velocityX: number) {
  'worklet';
  if (translationX <= -SWIPE_THRESHOLD || translationX >= SWIPE_THRESHOLD) return true;
  if (translationX < -18 && velocityX <= -SWIPE_VELOCITY) return true;
  if (translationX > 18 && velocityX >= SWIPE_VELOCITY) return true;
  return false;
}

function KeepStamp({ color }: { color: string }) {
  return (
    <View style={[styles.thumbBadge, { backgroundColor: color, shadowColor: color }]}>
      <ThumbsUp size={30} color="#fff" fill="#fff" strokeWidth={1.6} />
    </View>
  );
}

function DeckCard({
  item,
  active,
  leaving,
  leaveDecision,
  leaveVelocityX,
  leaveFromButton,
  leaveStartX = 0,
  leaveStartY = 0,
  exitDistance,
  width,
  height,
  keepColor,
  trashColor,
  showOriginal,
  onDecide,
  onLeaveDone,
}: {
  item: MediaItem;
  active: boolean;
  leaving: boolean;
  leaveDecision?: Decision;
  leaveVelocityX?: number;
  leaveFromButton?: boolean;
  leaveStartX?: number;
  leaveStartY?: number;
  exitDistance: number;
  width: number;
  height: number;
  keepColor: string;
  trashColor: string;
  showOriginal?: boolean;
  onDecide: (decision: Decision, startX: number, startY: number, velocityX: number) => void;
  onLeaveDone?: (mediaId: string) => void;
}) {
  const translateX = useSharedValue(leaving ? leaveStartX : 0);
  const translateY = useSharedValue(leaving ? leaveStartY : 0);
  const zoom = useSharedValue(active || leaving ? 1 : 0.93);
  const fade = useSharedValue(active || leaving ? 1 : 0.45);
  const flyingOut = useSharedValue(0);
  const wasActive = useRef(active);
  const leaveStarted = useRef(false);
  const onDecideRef = useRef(onDecide);
  const onLeaveDoneRef = useRef(onLeaveDone);
  onDecideRef.current = onDecide;
  onLeaveDoneRef.current = onLeaveDone;

  const notifyLeft = useCallback(() => {
    onLeaveDoneRef.current?.(item.id);
  }, [item.id]);

  const emitDecide = useCallback(
    (decision: Decision, startX: number, startY: number, velocityX: number) => {
      onDecideRef.current(decision, startX, startY, velocityX);
    },
    []
  );

  const markLeaveStarted = useCallback(() => {
    leaveStarted.current = true;
  }, []);

  useEffect(() => {
    if (leaving) {
      if (!leaveStarted.current && (leaveFromButton || flyingOut.value === 0)) {
        leaveStarted.current = true;
        flyingOut.value = 1;
        const direction = leaveDecision === 'keep' ? 1 : -1;
        const dest = direction * exitDistance;
        const duration = flyDuration(Math.abs(dest - translateX.value), leaveVelocityX ?? 0);
        translateX.value = withTiming(dest, {
          duration,
          easing: Easing.bezier(0.22, 0.72, 0.18, 1),
        });
        translateY.value = withTiming(translateY.value + direction * -20, {
          duration,
          easing: Easing.bezier(0.22, 0.72, 0.18, 1),
        });
        zoom.value = withTiming(0.96, { duration, easing: Easing.out(Easing.quad) });
        fade.value = withDelay(
          duration * 0.62,
          withTiming(0, { duration: duration * 0.38, easing: Easing.in(Easing.quad) }, (finished) => {
            if (finished) runOnJS(notifyLeft)();
          })
        );
      }
      wasActive.current = false;
      return;
    }

    if (active) {
      flyingOut.value = 0;
      leaveStarted.current = false;
      if (!wasActive.current) {
        translateX.value = 0;
        translateY.value = 0;
        zoom.value = 0.93;
        fade.value = 0.45;
        zoom.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) });
        fade.value = withTiming(1, { duration: 140, easing: Easing.out(Easing.quad) });
      } else {
        zoom.value = 1;
        fade.value = 1;
      }
    } else {
      zoom.value = 0.93;
      fade.value = 0.45;
      translateX.value = 0;
      translateY.value = 0;
    }
    wasActive.current = active;
  }, [
    active,
    exitDistance,
    fade,
    flyingOut,
    leaveDecision,
    leaveFromButton,
    leaveVelocityX,
    leaving,
    translateX,
    translateY,
    zoom,
  ]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(active && !leaving)
        .activeOffsetX([-10, 10])
        .onUpdate((event) => {
          translateX.value = event.translationX;
          translateY.value = event.translationY * 0.16;
        })
        .onEnd((event) => {
          const startX = event.translationX;
          const startY = event.translationY * 0.16;
          if (!shouldCommitSwipe(startX, event.velocityX)) {
            translateX.value = withSpring(0, { damping: 20, stiffness: 280 });
            translateY.value = withSpring(0, { damping: 20, stiffness: 280 });
            return;
          }
          const decision: Decision =
            startX < 0 || (startX === 0 && event.velocityX < 0) ? 'trash' : 'keep';
          const direction = decision === 'keep' ? 1 : -1;
          const dest = direction * exitDistance;
          const duration = flyDuration(Math.abs(dest - startX), event.velocityX);
          flyingOut.value = 1;
          translateX.value = withTiming(dest, {
            duration,
            easing: Easing.out(Easing.cubic),
          });
          translateY.value = withTiming(startY + direction * -16, {
            duration,
            easing: Easing.out(Easing.cubic),
          });
          fade.value = withDelay(
            duration * 0.7,
            withTiming(0, { duration: duration * 0.3, easing: Easing.in(Easing.quad) }, (finished) => {
              if (finished) runOnJS(notifyLeft)();
            })
          );
          runOnJS(markLeaveStarted)();
          runOnJS(emitDecide)(decision, startX, startY, event.velocityX);
        }),
    [active, emitDecide, exitDistance, fade, flyingOut, leaving, markLeaveStarted, notifyLeft, translateX, translateY]
  );

  const cardStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${translateX.value * 0.04}deg` },
      { scale: zoom.value },
    ],
  }));

  const keepStyle = useAnimatedStyle(() => ({
    opacity: active && !leaving ? Math.max(0, Math.min(1, translateX.value / SWIPE_THRESHOLD)) : 0,
    transform: [{ scale: 0.75 + Math.max(0, Math.min(1, translateX.value / SWIPE_THRESHOLD)) * 0.25 }],
  }));
  const trashStyle = useAnimatedStyle(() => ({
    opacity: active && !leaving ? Math.max(0, Math.min(1, -translateX.value / SWIPE_THRESHOLD)) : 0,
    transform: [{ scale: 0.75 + Math.max(0, Math.min(1, -translateX.value / SWIPE_THRESHOLD)) * 0.25 }],
  }));

  return (
    <>
      <GestureDetector gesture={pan}>
        <Animated.View
          pointerEvents={active && !leaving ? 'auto' : 'none'}
          style={[
            styles.card,
            leaving ? styles.flyingCard : active ? styles.activeCard : styles.nextCard,
            width > 0 ? { width, height } : null,
            cardStyle,
          ]}
        >
          <MediaView
            item={item}
            interactiveVideo={active && !leaving}
            showOriginal={Boolean(active && !leaving && showOriginal)}
            contentFit="cover"
          />
        </Animated.View>
      </GestureDetector>
      {active && !leaving ? (
        <>
          <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampLeft, keepStyle]}>
            <KeepStamp color={keepColor} />
            <Text style={[styles.stampText, { color: keepColor }]}>Conserver</Text>
          </Animated.View>
          <Animated.View pointerEvents="none" style={[styles.stamp, styles.stampRight, trashStyle]}>
            <Trash2 size={42} color={trashColor} fill={trashColor} />
            <Text style={[styles.stampText, { color: trashColor }]}>Supprimer</Text>
          </Animated.View>
        </>
      ) : null}
    </>
  );
}

export function SwipeScreen() {
  const { colors } = useTheme();
  const { headerHeight, tabBarHeight } = useTabChrome();
  const {
    permissionGranted,
    remainingMedia,
    scopedMedia,
    media,
    processedCount,
    trashMedia,
    state,
    activeFilterLabel,
    canUndo,
    handleDecide,
    handleUndo,
    handleChangeSortOrder,
    handleSelectScope,
    setActiveScreen,
    openResetDialog,
    requestAccess,
  } = useKlyp();

  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const queue = useMemo(
    () => remainingMedia.filter((item) => !skippedIds.includes(item.id)),
    [remainingMedia, skippedIds]
  );
  const current = queue[0] ?? null;
  const stack = queue.slice(0, 2);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [leaving, setLeaving] = useState<LeavingCard[]>([]);
  const [showOriginal, setShowOriginal] = useState(false);
  const pendingId = useRef<string | null>(null);
  const pendingButtonDecisions = useRef<Map<string, Decision>>(new Map());
  const handleDecideRef = useRef(handleDecide);
  handleDecideRef.current = handleDecide;
  const exitDistance = Math.max(stage.w, 360) + 220;

  const launchDecision = (
    item: MediaItem,
    decision: Decision,
    startX = 0,
    startY = 0,
    velocityX = 0,
    fromButton = false
  ) => {
    if (pendingId.current === item.id) return;
    pendingId.current = item.id;
    setSkippedIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    setLeaving((prev) => [
      ...prev.filter((entry) => entry.item.id !== item.id).slice(-4),
      { item, decision, startX, startY, velocityX, fromButton },
    ]);
    if (fromButton) {
      // The button uses the same leaving animation as a manual swipe.
      // The decision is committed only when that animation finishes.
      pendingButtonDecisions.current.set(item.id, decision);
    } else {
      handleDecide(item.id, decision);
    }
  };
  const launchDecisionRef = useRef(launchDecision);
  launchDecisionRef.current = launchDecision;
  const onStackDecide = useCallback(
    (item: MediaItem, decision: Decision, startX: number, startY: number, velocityX: number) => {
      launchDecisionRef.current(item, decision, startX, startY, velocityX);
    },
    []
  );

  const decide = (decision: Decision) => {
    if (!current) return;
    launchDecision(current, decision, 0, 0, 0, true);
  };

  const finishLeave = useCallback((mediaId: string) => {
    const pendingDecision = pendingButtonDecisions.current.get(mediaId);
    if (pendingDecision) {
      pendingButtonDecisions.current.delete(mediaId);
      handleDecideRef.current(mediaId, pendingDecision);
    }
    setLeaving((prev) => prev.filter((entry) => entry.item.id !== mediaId));
  }, []);

  useEffect(() => {
    setShowOriginal(false);
  }, [current?.id]);

  useEffect(() => {
    const remainingIds = new Set(remainingMedia.map((item) => item.id));
    setSkippedIds((prev) => {
      const next = prev.filter((id) => remainingIds.has(id));
      return next.length === prev.length ? prev : next;
    });
    if (pendingId.current && (!current || pendingId.current !== current.id)) {
      pendingId.current = null;
    }
  }, [current, remainingMedia]);

  const isAlbumActive = state.sortScope === 'album' && Boolean(state.selectedAlbum);
  const isFavoritesActive = isAlbumActive && state.selectedAlbum === FAVORITES_ALBUM_NAME;

  const onStageLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setStage({ w: width, h: height });
  };

  return (
    <View style={[styles.wrap, { paddingTop: headerHeight, paddingBottom: tabBarHeight }]}>
      <View style={styles.topBar}>
        <LiquidGlass style={styles.datePill}>
          <Text style={[styles.dateText, { color: colors.text }]} numberOfLines={1}>
            {current
              ? activeFilterLabel !== 'Toutes les photos'
                ? activeFilterLabel
                : `${formatDateShortFr(current.capturedAt)} · ${formatTimeFr(current.capturedAt)}`
              : activeFilterLabel || 'Terminé'}
          </Text>
        </LiquidGlass>
        <GlassButton
          onPress={() => handleChangeSortOrder(state.sortOrder === 'random' ? 'chronological' : 'random')}
          style={[
            styles.round44,
            state.sortOrder === 'random' ? { borderColor: 'rgba(0,122,255,0.42)' } : null,
          ]}
        >
          <Dices size={20} color={state.sortOrder === 'random' ? colors.blue : colors.text} />
        </GlassButton>
        <GlassButton
          onPress={() => setAlbumOpen(true)}
          style={[
            styles.round44,
            isFavoritesActive
              ? { borderColor: 'rgba(255,45,85,0.4)' }
              : isAlbumActive
                ? { borderColor: 'rgba(0,122,255,0.42)' }
                : null,
          ]}
        >
          {isFavoritesActive ? (
            <Heart size={19} color={colors.pink} fill="rgba(255,45,85,0.25)" />
          ) : (
            <FolderOpen size={20} color={isAlbumActive ? colors.blue : colors.text} />
          )}
        </GlassButton>
        <LiquidGauge
          trashCount={trashMedia.length}
          batchLimit={state.batchLimit}
          onPress={() => setActiveScreen('trash')}
        />
        <GlassButton
          onPress={() => {
            if (current?.type === 'photo') setShowOriginal((value) => !value);
          }}
          style={[
            styles.round44,
            styles.hdButton,
            showOriginal ? { backgroundColor: 'rgba(0,122,255,0.24)', borderColor: 'rgba(0,122,255,0.62)' } : null,
          ]}
          accessibilityLabel={showOriginal ? 'Afficher la miniature' : 'Afficher l’original en haute qualité'}
        >
          <Text style={[styles.hdText, { color: showOriginal ? colors.blue : colors.text }]}>HD</Text>
        </GlassButton>
        <GlassButton onPress={() => setActiveScreen('home')} style={[styles.round44, { marginLeft: 'auto' }]}>
          <X size={20} color={colors.text} />
        </GlassButton>
      </View>

      <View style={styles.stage} onLayout={onStageLayout}>
        {!permissionGranted ? (
          <LiquidGlass variant="card" style={styles.emptyCard}>
            <Images size={42} color={colors.textMuted} />
            <Text style={[styles.doneTitle, { color: colors.text }]}>Aucune photo à afficher</Text>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              Autorise l’accès à tes photos pour commencer le tri.
            </Text>
            <GlassButton onPress={() => void requestAccess()} style={styles.cta}>
              <Text style={{ color: colors.blue, fontWeight: '700' }}>Autoriser Photos</Text>
            </GlassButton>
          </LiquidGlass>
        ) : current || leaving.length > 0 ? (
          <>
            {[
              ...stack
                .filter((item) => !leaving.some((entry) => entry.item.id === item.id))
                .slice()
                .reverse()
                .map((item) => ({ item, leave: null as LeavingCard | null })),
              ...leaving.map((entry) => ({ item: entry.item, leave: entry })),
            ].map(({ item, leave }) => {
              const size =
                stage.w > 0 && stage.h > 0
                  ? fitMediaSize(stage.w * 0.94, stage.h * 0.96, item.width, item.height)
                  : { width: 0, height: 0 };
              return (
                <DeckCard
                  key={item.id}
                  item={item}
                  active={!leave && item.id === current?.id}
                  leaving={Boolean(leave)}
                  leaveDecision={leave?.decision}
                  leaveVelocityX={leave?.velocityX}
                  leaveFromButton={leave?.fromButton}
                  leaveStartX={leave?.startX}
                  leaveStartY={leave?.startY}
                  exitDistance={exitDistance}
                  width={size.width}
                  height={size.height}
                  keepColor={colors.green}
                  trashColor={colors.red}
                  showOriginal={showOriginal}
                  onDecide={(decision, startX, startY, velocityX) =>
                    onStackDecide(item, decision, startX, startY, velocityX)
                  }
                  onLeaveDone={finishLeave}
                />
              );
            })}
          </>
        ) : (
          <LiquidGlass variant="card" style={styles.doneCard}>
            {scopedMedia.length === 0 ? (
              <>
                <Images size={44} color={colors.textMuted} />
                <Text style={[styles.doneTitle, { color: colors.text }]}>Aucune photo à trier</Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {activeFilterLabel !== 'Toutes les photos'
                    ? `Aucune photo dans « ${activeFilterLabel} ».`
                    : 'Aucune photo disponible dans cette galerie.'}
                </Text>
              </>
            ) : (
              <>
                <CheckCircle2 size={44} color={colors.green} />
                <Text style={[styles.doneTitle, { color: colors.text }]}>
                  {activeFilterLabel !== 'Toutes les photos' ? `${activeFilterLabel} trié` : 'Galerie triée'}
                </Text>
                <Text style={{ color: colors.textMuted }}>
                  {processedCount} / {scopedMedia.length} médias traités
                </Text>
              </>
            )}
            {trashMedia.length > 0 ? (
              <GlassButton onPress={() => setActiveScreen('trash')} style={styles.cta}>
                <Text style={{ color: colors.blue, fontWeight: '700' }}>
                  Vérifier la corbeille ({trashMedia.length})
                </Text>
              </GlassButton>
            ) : (
              <GlassButton onPress={() => setActiveScreen('summary')} style={styles.cta}>
                <Text style={{ color: colors.blue, fontWeight: '700' }}>Voir le bilan</Text>
              </GlassButton>
            )}
            {isAlbumActive ? (
              <GlassButton onPress={() => handleSelectScope('all', null)} style={styles.cta}>
                <Images size={16} color={colors.text} />
                <Text style={{ color: colors.text, fontWeight: '600' }}>Toutes les photos</Text>
              </GlassButton>
            ) : (
              <GlassButton onPress={openResetDialog} style={styles.cta}>
                <RotateCcw size={16} color={colors.text} />
                <Text style={{ color: colors.text, fontWeight: '600' }}>Recommencer</Text>
              </GlassButton>
            )}
          </LiquidGlass>
        )}
      </View>

      {current ? (
        <View style={styles.actions}>
          <View style={styles.actionCol}>
            <GlassButton onPress={() => decide('trash')} style={styles.round68}>
              <Trash2 size={26} color={colors.red} strokeWidth={2} />
            </GlassButton>
            <Text style={[styles.actionLabel, { color: colors.textMuted }]}>Corbeille</Text>
          </View>
          <View style={[styles.actionCol, { paddingTop: 6 }]}>
            <GlassButton onPress={handleUndo} disabled={!canUndo} style={styles.round56}>
              <Undo2 size={22} color={colors.blue} strokeWidth={2} />
            </GlassButton>
            <Text style={[styles.actionLabel, { color: colors.textMuted }]}>Annuler</Text>
          </View>
          <View style={styles.actionCol}>
            <GlassButton onPress={() => decide('keep')} style={styles.round68}>
              <Check size={28} color={colors.green} strokeWidth={2.4} />
            </GlassButton>
            <Text style={[styles.actionLabel, { color: colors.textMuted }]}>Garder</Text>
          </View>
        </View>
      ) : null}

      <AlbumSheet visible={albumOpen} onClose={() => setAlbumOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 0, paddingHorizontal: 8 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
    paddingVertical: 6,
  },
  datePill: {
    height: 44,
    maxWidth: 172,
    borderRadius: 999,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  dateText: { fontSize: 12.5, fontWeight: '600' },
  round44: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hdButton: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  hdText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  gauge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  gaugeFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'visible',
  },
  wave: {
    position: 'absolute',
    top: -7,
    left: 0,
    width: 88,
    height: 9,
  },
  gaugeSheen: {
    position: 'absolute',
    top: 2,
    left: 6,
    right: 6,
    height: '38%',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.28)',
    zIndex: 2,
  },
  gaugeIcon: {
    zIndex: 3,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  nextCard: {
    position: 'absolute',
    zIndex: 1,
  },
  activeCard: {
    zIndex: 4,
  },
  flyingCard: {
    position: 'absolute',
    zIndex: 8,
  },
  leavingLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 8,
  },
  card: {
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: '#0f172a',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.32,
    shadowRadius: 24,
    elevation: 10,
  },
  thumbBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.88)',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.42,
    shadowRadius: 14,
    elevation: 8,
  },
  stamp: {
    position: 'absolute',
    top: '42%',
    alignItems: 'center',
    gap: 6,
    zIndex: 12,
  },
  stampLeft: { left: 16 },
  stampRight: { right: 16 },
  stampText: { fontSize: 26, fontWeight: '700' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 28,
    paddingBottom: 8,
    paddingTop: 8,
  },
  actionCol: { alignItems: 'center', gap: 6 },
  round68: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  round56: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 12, fontWeight: '600' },
  doneCard: {
    width: '92%',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyCard: {
    width: '92%',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    textAlign: 'center',
    lineHeight: 20,
  },
  doneTitle: { fontSize: 22, fontWeight: '700' },
  cta: {
    minHeight: 48,
    width: '100%',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
});

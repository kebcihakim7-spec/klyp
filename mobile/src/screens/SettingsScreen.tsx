import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, FolderOpen, Moon, Smartphone, Sun } from 'lucide-react-native';
import { BATCH_LIMIT_OPTIONS, ThemeMode } from '../types';
import { useKlyp } from '../context/KlypContext';
import { useTheme } from '../context/ThemeContext';
import { GlassButton, LiquidGlass } from '../components/LiquidGlass';
import { MediaView } from '../components/MediaView';
import { useTabChrome } from '../components/tabChrome';

export function SettingsScreen() {
  const { colors } = useTheme();
  const {
    state,
    albums,
    accessMode,
    handleThemeModeChange,
    handleBatchLimitChange,
    handleAccessPress,
    handleStartWithFilter,
    handleSelectScope,
    setActiveScreen,
  } = useKlyp();
  const { headerHeight, tabBarHeight } = useTabChrome();

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={[
        styles.wrap,
        { paddingTop: headerHeight, paddingBottom: tabBarHeight + 16 },
      ]}
      contentInsetAdjustmentBehavior="never"
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.label, { color: colors.textMuted }]}>Apparence</Text>
      <LiquidGlass style={styles.themeRow}>
        {(
          [
            { id: 'light', label: 'Clair', Icon: Sun },
            { id: 'dark', label: 'Sombre', Icon: Moon },
            { id: 'system', label: 'Système', Icon: Smartphone },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = state.themeMode === id;
          return (
            <Pressable
              key={id}
              onPress={() => handleThemeModeChange(id as ThemeMode)}
              style={[styles.themeBtn, active ? styles.themeBtnActive : null]}
            >
              <Icon size={14} color={active ? colors.blue : colors.textMuted} />
              <Text style={{ color: active ? colors.blue : colors.text, fontWeight: '600', fontSize: 12.5 }}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </LiquidGlass>

      <Text style={[styles.label, { color: colors.textMuted }]}>Rappel corbeille</Text>
      <View style={styles.limitRow}>
        {BATCH_LIMIT_OPTIONS.map((limit) => {
          const active = state.batchLimit === limit;
          return (
            <GlassButton
              key={limit}
              onPress={() => handleBatchLimitChange(limit)}
              style={[styles.limitBtn, active ? { borderColor: colors.blue } : null]}
            >
              <Text style={{ color: active ? colors.blue : colors.text, fontWeight: '700' }}>{limit}</Text>
            </GlassButton>
          );
        })}
      </View>

      <GlassButton onPress={() => void handleAccessPress()} style={styles.fullBtn}>
        <Text style={{ color: colors.blue, fontWeight: '700' }}>
          Accès galerie : {accessMode === 'full' ? 'Complet' : 'Limité'}
        </Text>
      </GlassButton>

      {albums.length > 0 ? (
        <>
          <Text style={[styles.label, { color: colors.textMuted }]}>Albums</Text>
          {albums.map((album) => {
            const active = state.sortScope === 'album' && state.selectedAlbum === album.name;
            return (
              <Pressable
                key={album.id}
                onPress={() => handleStartWithFilter('album', album.name)}
                style={styles.albumRow}
              >
                <View style={styles.albumCover}>
                  <MediaView item={album.coverItem} thumbnail />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.albumName, { color: colors.text }]}>{album.name}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {album.count} média{album.count > 1 ? 's' : ''}
                  </Text>
                </View>
                {active ? (
                  <View style={[styles.check, { backgroundColor: colors.blue }]}>
                    <Check size={14} color="#fff" />
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </>
      ) : null}

      <GlassButton
        onPress={() => {
          handleSelectScope('all', null);
          setActiveScreen('swipe');
        }}
        style={styles.fullBtn}
      >
        <FolderOpen size={16} color={colors.blue} />
        <Text style={{ color: colors.text, fontWeight: '600' }}>Toutes les photos</Text>
      </GlassButton>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minHeight: 0,
  },
  wrap: {
    paddingHorizontal: 16,
    gap: 12,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  themeRow: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    gap: 4,
  },
  themeBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  themeBtnActive: {
    backgroundColor: 'rgba(0,122,255,0.18)',
  },
  limitRow: {
    flexDirection: 'row',
    gap: 8,
  },
  limitBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullBtn: {
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  albumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  albumCover: {
    width: 44,
    height: 44,
    borderRadius: 12,
    overflow: 'hidden',
  },
  albumName: {
    fontSize: 14,
    fontWeight: '600',
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

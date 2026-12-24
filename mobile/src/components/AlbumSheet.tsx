import React, { useMemo } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Check,
  Dices,
  Folder,
  Heart,
  Image as ImageIcon,
  Images,
  MonitorPlay,
  MoreHorizontal,
  Scan,
  Video,
  X,
} from 'lucide-react-native';
import { FAVORITES_ALBUM_NAME, SmartFilterId } from '../types';
import { buildRecentAndUtilityTiles, SmartTileData } from '../lib/smartFilters';
import { useKlyp } from '../context/KlypContext';
import { useTheme } from '../context/ThemeContext';
import { GlassButton, LiquidGlass } from './LiquidGlass';
import { MediaView } from './MediaView';

function UtilityIcon({ id, color }: { id: SmartFilterId; color: string }) {
  const props = { size: 18, color, strokeWidth: 2.1 };
  switch (id) {
    case 'shuffle':
      return <Dices {...props} />;
    case 'favorites':
      return <Heart {...props} fill={color} />;
    case 'screenshots':
      return <Scan {...props} />;
    case 'videos':
      return <Video {...props} fill={color} />;
    case 'photos':
      return <ImageIcon {...props} />;
    case 'recordings':
      return <MonitorPlay {...props} />;
    default:
      return <MoreHorizontal {...props} />;
  }
}

export function AlbumSheet({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const {
    media,
    albums,
    remainingMedia,
    state,
    activeFilterLabel,
    handleSelectScope,
    handleStartWithFilter,
  } = useKlyp();

  const undecided = useMemo(
    () => media.filter((item) => !state.decisions[item.id] && !state.recentlyDeleted[item.id]),
    [media, state.decisions, state.recentlyDeleted]
  );
  const { recent, utilities } = useMemo(() => buildRecentAndUtilityTiles(undecided), [undecided]);
  const customAlbums = albums.filter((album) => !album.isFavorites && album.name !== FAVORITES_ALBUM_NAME);
  const allActive = state.smartFilter === 'all' || (!state.smartFilter && state.sortScope === 'all');

  const openTile = (tile: SmartTileData) => {
    if (tile.count === 0) return;
    handleStartWithFilter(tile.id, tile.albumName ?? null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable onPress={() => {}} style={styles.sheetHit}>
          <LiquidGlass variant="sheet" style={styles.sheet}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Utilitaires</Text>
            <GlassButton onPress={onClose} style={styles.close}>
              <X size={16} color={colors.text} />
            </GlassButton>
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <Pressable
              onPress={() => {
                handleSelectScope('all', null);
                onClose();
              }}
              style={[
                styles.allRow,
                allActive ? { borderColor: colors.blue, backgroundColor: 'rgba(0,122,255,0.14)' } : null,
              ]}
            >
              <View style={styles.allIcon}>
                <Images size={20} color={colors.blue} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.tileTitle, { color: colors.text }]}>Toutes les photos</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {remainingMedia.length} à trier · {media.length} au total
                </Text>
              </View>
              {allActive ? (
                <View style={[styles.check, { backgroundColor: colors.blue }]}>
                  <Check size={14} color="#fff" />
                </View>
              ) : null}
            </Pressable>

            <Text style={[styles.section, { color: colors.text }]}>Récent</Text>
            <View style={styles.grid}>
              {recent.map((tile) => (
                <Pressable key={tile.id} onPress={() => openTile(tile)} style={[styles.tile, tile.count === 0 ? { opacity: 0.55 } : null]}>
                  <View style={styles.cover}>
                    {tile.coverItem ? <MediaView item={tile.coverItem} thumbnail /> : <View style={styles.emptyCover} />}
                    <View style={styles.badgeWrap}>
                      {tile.dateBadge ? (
                        <>
                          <Text style={styles.badgeMonth}>{tile.dateBadge.month}</Text>
                          <Text style={styles.badgeDay}>{tile.dateBadge.day}</Text>
                        </>
                      ) : (
                        <MoreHorizontal size={18} color="#fff" />
                      )}
                    </View>
                  </View>
                  <Text style={[styles.tileLabel, { color: colors.text }]} numberOfLines={1}>{tile.label}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>{tile.count}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.section, { color: colors.text }]}>Utilitaires</Text>
            <View style={styles.grid}>
              {utilities.map((tile) => (
                <Pressable key={tile.id} onPress={() => openTile(tile)} style={[styles.tile, tile.count === 0 ? { opacity: 0.55 } : null]}>
                  <View style={styles.cover}>
                    {tile.coverItem ? <MediaView item={tile.coverItem} thumbnail /> : <View style={styles.emptyCover} />}
                    <View style={styles.badgeWrap}>
                      <UtilityIcon id={tile.id} color="#fff" />
                    </View>
                  </View>
                  <Text style={[styles.tileLabel, { color: colors.text }]} numberOfLines={1}>{tile.label}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>{tile.count}</Text>
                </Pressable>
              ))}
            </View>

            {customAlbums.length > 0 ? (
              <>
                <Text style={[styles.section, { color: colors.text }]}>Albums</Text>
                <View style={styles.grid}>
                  {customAlbums.map((album) => {
                    const active = state.selectedAlbum === album.name;
                    return (
                      <Pressable
                        key={album.id}
                        onPress={() => {
                          handleStartWithFilter('album', album.name);
                          onClose();
                        }}
                        style={styles.tile}
                      >
                        <View style={[styles.cover, active ? { borderColor: colors.blue, borderWidth: 2 } : null]}>
                          <MediaView item={album.coverItem} thumbnail />
                          <View style={styles.badgeWrap}>
                            <Folder size={18} color="#fff" />
                          </View>
                        </View>
                        <Text style={[styles.tileLabel, { color: colors.text }]} numberOfLines={1}>{album.name}</Text>
                        <Text style={{ color: colors.textMuted, fontSize: 11 }}>{album.remainingCount ?? album.count}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>{activeFilterLabel}</Text>
          </ScrollView>
          </LiquidGlass>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.32)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: 12,
  },
  sheetHit: {
    width: '100%',
    maxWidth: 404,
  },
  sheet: {
    width: '100%',
    maxHeight: '84%',
    borderRadius: 28,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255,255,255,0.40)',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  close: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 16,
    gap: 12,
  },
  allRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.48)',
    padding: 10,
  },
  allIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(0,122,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileTitle: {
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
  section: {
    fontSize: 15.5,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tile: {
    width: '31%',
    gap: 6,
  },
  cover: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: 'rgba(100,116,139,0.12)',
  },
  emptyCover: {
    flex: 1,
  },
  badgeWrap: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  badgeMonth: {
    color: '#fff',
    fontSize: 9.5,
    fontWeight: '700',
  },
  badgeDay: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '800',
  },
  tileLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
});

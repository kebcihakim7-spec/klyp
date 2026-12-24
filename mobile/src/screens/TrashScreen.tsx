import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AlertTriangle, Check, CheckSquare, RotateCcw, Square, Trash2, X } from 'lucide-react-native';
import { formatBytes, formatDateFr, formatDateShortFr, MediaItem } from '../types';
import { useKlyp } from '../context/KlypContext';
import { useTheme } from '../context/ThemeContext';
import { GlassButton, LiquidGlass } from '../components/LiquidGlass';
import { MediaView } from '../components/MediaView';
import { useTabChrome } from '../components/tabChrome';

export function TrashScreen() {
  const { colors } = useTheme();
  const {
    trashMedia,
    trashBytes,
    state,
    handleRemoveFromTrash,
    handleRemoveManyFromTrash,
    confirmDelete,
    setActiveScreen,
  } = useKlyp();
  const { headerHeight, tabBarHeight } = useTabChrome();
  const [preview, setPreview] = useState<MediaItem | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);

  const selectedItems = useMemo(
    () => trashMedia.filter((item) => selectedIds.includes(item.id)),
    [trashMedia, selectedIds]
  );
  const allSelected = trashMedia.length > 0 && selectedIds.length === trashMedia.length;
  const limitReached = trashMedia.length >= state.batchLimit;
  const confirmCount = confirmIds?.length ?? 0;
  const confirmBytes = trashMedia
    .filter((item) => confirmIds?.includes(item.id))
    .reduce((sum, item) => sum + item.sizeBytes, 0);

  const toggle = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <View style={[styles.wrap, { paddingTop: headerHeight, paddingBottom: tabBarHeight }]}>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        {trashMedia.length} média{trashMedia.length > 1 ? 's' : ''} à vérifier
        {trashBytes > 0 ? ` · ${formatBytes(trashBytes)}` : ''}
      </Text>

      {trashMedia.length > 0 ? (
        <>
          {limitReached ? (
            <View style={styles.alert}>
              <AlertTriangle size={16} color="#D70015" />
              <Text style={styles.alertText}>Seuil atteint ({state.batchLimit} photos)</Text>
            </View>
          ) : null}

          <View style={styles.toolbar}>
            <GlassButton
              onPress={() => {
                setSelectMode((v) => !v);
                setSelectedIds([]);
              }}
              style={styles.toolBtn}
            >
              {selectMode ? <X size={16} color={colors.blue} /> : <CheckSquare size={16} color={colors.text} />}
              <Text style={{ color: selectMode ? colors.blue : colors.text, fontWeight: '600' }}>
                {selectMode ? 'OK' : 'Sélectionner'}
              </Text>
            </GlassButton>
            {selectMode ? (
              <GlassButton
                onPress={() => setSelectedIds(allSelected ? [] : trashMedia.map((item) => item.id))}
                style={styles.toolBtn}
              >
                {allSelected ? <Square size={16} color={colors.textMuted} /> : <CheckSquare size={16} color={colors.blue} />}
                <Text style={{ color: colors.text, fontWeight: '600' }}>{allSelected ? 'Aucun' : 'Tout'}</Text>
              </GlassButton>
            ) : (
              <GlassButton onPress={() => setConfirmIds(trashMedia.map((item) => item.id))} style={styles.toolBtn}>
                <Trash2 size={16} color={colors.red} />
                <Text style={{ color: colors.red, fontWeight: '600' }}>Supprimer</Text>
              </GlassButton>
            )}
          </View>

          <FlatList
            style={{ flex: 1 }}
            data={trashMedia}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperStyle={{ gap: 12 }}
            contentContainerStyle={{ gap: 12, paddingBottom: selectMode ? 90 : 16 }}
            contentInsetAdjustmentBehavior="never"
            renderItem={({ item }) => {
              const selected = selectedIds.includes(item.id);
              return (
                <LiquidGlass
                  variant="card"
                  style={[styles.card, selected ? { borderColor: colors.blue, borderWidth: 2 } : null]}
                >
                  <Pressable
                    onPress={() => (selectMode ? toggle(item.id) : setPreview(item))}
                    style={styles.thumb}
                  >
                    <MediaView item={item} thumbnail />
                    {selectMode ? (
                      <View style={[styles.selectDot, selected ? { backgroundColor: colors.blue, borderColor: colors.blue } : null]}>
                        <Check size={14} color="#fff" />
                      </View>
                    ) : null}
                  </Pressable>
                  <View style={styles.cardMeta}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardName, { color: colors.text }]} numberOfLines={1}>
                        {item.filename}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                        {formatDateShortFr(item.capturedAt)}
                      </Text>
                    </View>
                    {!selectMode ? (
                      <GlassButton onPress={() => handleRemoveFromTrash(item.id)} style={styles.keepBtn}>
                        <RotateCcw size={16} color={colors.green} />
                      </GlassButton>
                    ) : null}
                  </View>
                </LiquidGlass>
              );
            }}
          />

          {selectMode ? (
            <LiquidGlass style={styles.selectBar}>
              <Text style={{ color: colors.text, fontWeight: '600' }}>
                {selectedIds.length} sélectionnée{selectedIds.length > 1 ? 's' : ''}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <GlassButton
                  disabled={selectedIds.length === 0}
                  onPress={() => {
                    handleRemoveManyFromTrash(selectedIds);
                    setSelectedIds([]);
                    setSelectMode(false);
                  }}
                  style={styles.miniBtn}
                >
                  <Text style={{ color: colors.green, fontWeight: '700' }}>Garder</Text>
                </GlassButton>
                <GlassButton
                  disabled={selectedIds.length === 0}
                  onPress={() => setConfirmIds(selectedItems.map((item) => item.id))}
                  style={styles.miniBtn}
                >
                  <Text style={{ color: colors.red, fontWeight: '700' }}>Supprimer</Text>
                </GlassButton>
              </View>
            </LiquidGlass>
          ) : null}
        </>
      ) : (
        <LiquidGlass style={styles.empty}>
          <Check size={48} color={colors.green} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Corbeille vide</Text>
          <GlassButton onPress={() => setActiveScreen('swipe')} style={styles.emptyBtn}>
            <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 16 }}>Trier</Text>
          </GlassButton>
        </LiquidGlass>
      )}

      <Modal visible={Boolean(preview)} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <Pressable style={styles.overlay} onPress={() => setPreview(null)}>
          {preview ? (
            <Pressable onPress={() => {}}>
              <LiquidGlass variant="sheet" style={styles.preview}>
              <View style={styles.previewMedia}>
                <MediaView item={preview} interactiveVideo contentFit="contain" />
              </View>
              <View style={styles.previewMeta}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.cardName, { color: colors.text }]}>{preview.filename}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                    {formatDateFr(preview.capturedAt)}
                    {preview.sizeBytes > 0 ? ` · ${formatBytes(preview.sizeBytes)}` : ''}
                  </Text>
                </View>
                <GlassButton
                  onPress={() => {
                    handleRemoveFromTrash(preview.id);
                    setPreview(null);
                  }}
                  style={styles.miniBtn}
                >
                  <Text style={{ color: colors.green, fontWeight: '700' }}>Garder</Text>
                </GlassButton>
                <GlassButton
                  onPress={() => {
                    setConfirmIds([preview.id]);
                    setPreview(null);
                  }}
                  style={styles.miniBtn}
                >
                  <Text style={{ color: colors.red, fontWeight: '700' }}>Supprimer</Text>
                </GlassButton>
              </View>
              </LiquidGlass>
            </Pressable>
          ) : null}
        </Pressable>
      </Modal>

      <Modal visible={Boolean(confirmIds)} transparent animationType="fade" onRequestClose={() => setConfirmIds(null)}>
        <Pressable style={styles.sheetOverlay} onPress={() => setConfirmIds(null)}>
          <View style={styles.confirmWrap}>
            <LiquidGlass variant="sheet" style={styles.confirmSheet}>
              <View style={styles.confirmHead}>
                <Text style={[styles.confirmTitle, { color: colors.text }]}>
                  Supprimer {confirmCount} {confirmCount > 1 ? 'médias' : 'média'} ?
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {confirmBytes > 0 ? `${formatBytes(confirmBytes)} · ` : ''}
                  Les fichiers iront dans Supprimées récemment
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  const ids = confirmIds ?? [];
                  setConfirmIds(null);
                  setSelectedIds([]);
                  setSelectMode(false);
                  void confirmDelete(ids);
                }}
                style={styles.confirmDelete}
              >
                <Text style={{ color: colors.red, fontWeight: '700', fontSize: 17 }}>Supprimer</Text>
              </Pressable>
            </LiquidGlass>
            <GlassButton onPress={() => setConfirmIds(null)} style={styles.cancelBtn}>
              <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 17 }}>Annuler</Text>
            </GlassButton>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 0, paddingHorizontal: 16, paddingTop: 8 },
  subtitle: { fontSize: 12.5, fontWeight: '500', marginBottom: 10 },
  alert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,59,48,0.12)',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
  },
  alertText: { color: '#D70015', fontWeight: '600', fontSize: 13 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  toolBtn: {
    minHeight: 44,
    borderRadius: 999,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  card: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  thumb: { width: '100%', aspectRatio: 4 / 3, backgroundColor: 'rgba(148,163,184,0.25)' },
  selectDot: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  cardName: { fontSize: 12, fontWeight: '600' },
  keepBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
    borderRadius: 999,
    padding: 8,
    paddingLeft: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniBtn: {
    minHeight: 38,
    borderRadius: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    marginTop: 24,
    borderRadius: 30,
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  emptyTitle: { fontSize: 18, fontWeight: '600' },
  emptyBtn: {
    marginTop: 12,
    minHeight: 50,
    borderRadius: 999,
    paddingHorizontal: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  preview: {
    width: '100%',
    maxWidth: 398,
    borderRadius: 24,
    padding: 8,
  },
  previewMedia: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  previewMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
  },
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.28)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: 12,
  },
  confirmWrap: { gap: 8, width: '100%', maxWidth: 398 },
  confirmSheet: { borderRadius: 16, overflow: 'hidden' },
  confirmHead: { padding: 16, alignItems: 'center' },
  confirmTitle: { fontSize: 14, fontWeight: '600' },
  confirmDelete: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  cancelBtn: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

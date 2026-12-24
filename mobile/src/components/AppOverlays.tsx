import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKlyp } from '../context/KlypContext';
import { useTheme } from '../context/ThemeContext';
import { formatBytes } from '../types';
import { GlassButton, LiquidGlass } from './LiquidGlass';

export function AppOverlays() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const {
    toast,
    isLimitModalOpen,
    isResetDialogOpen,
    trashMedia,
    trashBytes,
    dismissLimitModal,
    closeResetDialog,
    confirmReset,
    setActiveScreen,
  } = useKlyp();

  return (
    <>
      {toast ? (
        <LiquidGlass style={[styles.toast, { bottom: Math.max(insets.bottom, 8) + 64 }]}>
          <Text style={{ color: colors.text, fontWeight: '600', fontSize: 12 }}>{toast.message}</Text>
        </LiquidGlass>
      ) : null}

      <Modal visible={isLimitModalOpen} transparent animationType="fade" onRequestClose={dismissLimitModal}>
        <Pressable style={styles.overlay} onPress={dismissLimitModal}>
          <View style={styles.sheetWrap}>
            <LiquidGlass variant="sheet" style={styles.sheet}>
              <View style={styles.sheetHead}>
                <Text style={[styles.sheetTitle, { color: colors.text }]}>
                  {trashMedia.length} photos en corbeille
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {trashBytes > 0 ? `${formatBytes(trashBytes)} prêts à vérifier` : 'Prêts à vérifier'}
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  dismissLimitModal();
                  setActiveScreen('trash');
                }}
                style={styles.sheetAction}
              >
                <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 17 }}>Ouvrir la corbeille</Text>
              </Pressable>
            </LiquidGlass>
            <GlassButton onPress={dismissLimitModal} style={styles.cancel}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 17 }}>Continuer</Text>
            </GlassButton>
          </View>
        </Pressable>
      </Modal>

      <Modal visible={isResetDialogOpen} transparent animationType="fade" onRequestClose={closeResetDialog}>
        <Pressable style={styles.overlay} onPress={closeResetDialog}>
          <View style={styles.sheetWrap}>
            <LiquidGlass variant="sheet" style={styles.sheet}>
              <View style={styles.sheetHead}>
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Réinitialiser le tri ?</Text>
              </View>
              <Pressable onPress={() => void confirmReset()} style={styles.sheetAction}>
                <Text style={{ color: colors.red, fontWeight: '700', fontSize: 17 }}>Réinitialiser</Text>
              </Pressable>
            </LiquidGlass>
            <GlassButton onPress={closeResetDialog} style={styles.cancel}>
              <Text style={{ color: colors.blue, fontWeight: '700', fontSize: 17 }}>Annuler</Text>
            </GlassButton>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.28)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: 12,
  },
  sheetWrap: { gap: 8, width: '100%', maxWidth: 398 },
  sheet: { borderRadius: 16, overflow: 'hidden' },
  sheetHead: { padding: 16, alignItems: 'center' },
  sheetTitle: { fontSize: 14, fontWeight: '600' },
  sheetAction: { minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  cancel: {
    minHeight: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { KlypProvider, useKlyp } from './src/context/KlypContext';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { ScreenBackground, GlassButton, LiquidGlass } from './src/components/LiquidGlass';
import { TopNav } from './src/components/TopNav';
import { BottomTabBar } from './src/components/BottomTabBar';
import { HomeScreen } from './src/screens/HomeScreen';
import { SwipeScreen } from './src/screens/SwipeScreen';
import { TrashScreen } from './src/screens/TrashScreen';
import { SummaryScreen } from './src/screens/SummaryScreen';
import { formatBytes } from './src/types';

function KlypApp() {
  const { colors, isDark } = useTheme();
  const {
    ready,
    activeScreen,
    setActiveScreen,
    toast,
    isLimitModalOpen,
    isResetDialogOpen,
    trashMedia,
    trashBytes,
    dismissLimitModal,
    closeResetDialog,
    confirmReset,
  } = useKlyp();

  if (!ready) {
    return (
      <View style={[styles.boot, { backgroundColor: colors.bg }]}>
        <ActivityIndicator color={colors.blue} />
      </View>
    );
  }

  return (
    <ScreenBackground>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <TopNav activeScreen={activeScreen} />
      <View style={styles.main}>
        {activeScreen === 'home' ? <HomeScreen /> : null}
        {activeScreen === 'swipe' ? <SwipeScreen /> : null}
        {activeScreen === 'trash' ? <TrashScreen /> : null}
        {activeScreen === 'summary' ? <SummaryScreen /> : null}
      </View>
      <BottomTabBar activeScreen={activeScreen} onNavigate={setActiveScreen} />

      {toast ? (
        <LiquidGlass style={styles.toast}>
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
    </ScreenBackground>
  );
}

function ThemedRoot() {
  const { state } = useKlyp();
  return (
    <ThemeProvider mode={state.themeMode}>
      <KlypApp />
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KlypProvider>
          <ThemedRoot />
        </KlypProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  boot: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  main: { flex: 1 },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 100,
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

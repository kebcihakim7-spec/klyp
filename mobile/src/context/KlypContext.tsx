import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Linking, Platform } from 'react-native';
import { router, usePathname } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  AlbumSummary,
  Decision,
  MediaItem,
  PersistedState,
  ScreenId,
  SmartFilterId,
  SortOrder,
  SortScope,
  ThemeMode,
} from '../types';
import { getSmartFilterLabel, matchesSmartFilter } from '../lib/smartFilters';
import {
  checkLibraryPermission,
  deleteLibraryAssets,
  loadPhotoLibrary,
  openLimitedPicker,
  requestLibraryPermission,
} from '../lib/library';
import {
  createInitialState,
  loadLibraryCache,
  loadPersistedState,
  saveLibraryCache,
  savePersistedState,
} from '../lib/storage';
import { SCREEN_HREF, screenFromPath } from '../navigation';

interface ToastState {
  id: number;
  message: string;
}

interface KlypContextValue {
  ready: boolean;
  loadingLibrary: boolean;
  permissionGranted: boolean;
  accessMode: 'full' | 'limited';
  state: PersistedState;
  media: MediaItem[];
  albums: AlbumSummary[];
  activeScreen: ScreenId;
  remainingMedia: MediaItem[];
  trashMedia: MediaItem[];
  scopedMedia: MediaItem[];
  processedCount: number;
  keptCount: number;
  trashBytes: number;
  activeFilterLabel: string;
  canUndo: boolean;
  toast: ToastState | null;
  isLimitModalOpen: boolean;
  isResetDialogOpen: boolean;
  setActiveScreen: (screen: ScreenId) => void;
  requestAccess: () => Promise<void>;
  refreshLibrary: () => Promise<void>;
  handleDecide: (mediaId: string, decision: Decision) => void;
  handleUndo: () => void;
  handleRemoveFromTrash: (mediaId: string) => void;
  handleRemoveManyFromTrash: (ids: string[]) => void;
  confirmDelete: (ids: string[]) => Promise<void>;
  handleChangeSortOrder: (order: SortOrder) => void;
  handleSelectScope: (scope: SortScope, albumName: string | null) => void;
  handleStartWithFilter: (filter: SmartFilterId, albumName?: string | null) => void;
  handleThemeModeChange: (mode: ThemeMode) => void;
  handleBatchLimitChange: (limit: number) => void;
  handleAccessPress: () => Promise<void>;
  dismissLimitModal: () => void;
  openResetDialog: () => void;
  closeResetDialog: () => void;
  confirmReset: () => Promise<void>;
  showToast: (message: string) => void;
}

const KlypContext = createContext<KlypContextValue | null>(null);

function deterministicShuffle<T extends { id: string }>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed || 1;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function KlypProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<PersistedState>(createInitialState);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [albums, setAlbums] = useState<AlbumSummary[]>([]);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [accessMode, setAccessMode] = useState<'full' | 'limited'>('full');
  const [loadingLibrary, setLoadingLibrary] = useState(false);
  const pathname = usePathname();
  const [activeScreen, setActiveScreenState] = useState<ScreenId>('home');
  const [shuffleSeed, setShuffleSeed] = useState(() => Date.now() % 100000);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoKeepCache = useRef<Map<string, MediaItem>>(new Map());

  useEffect(() => {
    setActiveScreenState(screenFromPath(pathname));
  }, [pathname]);

  const setActiveScreen = useCallback((screen: ScreenId) => {
    setActiveScreenState(screen);
    router.navigate(SCREEN_HREF[screen]);
  }, []);

  const showToast = useCallback((message: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message });
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  const refreshLibrary = useCallback(async () => {
    if (Platform.OS === 'web') {
      setPermissionGranted(false);
      return;
    }
    setLoadingLibrary(true);
    try {
      const permission = await checkLibraryPermission();
      const granted = permission.granted || permission.accessPrivileges === 'limited';
      setPermissionGranted(granted);
      setAccessMode(permission.accessPrivileges === 'limited' ? 'limited' : 'full');
      if (!granted) {
        setMedia([]);
        setAlbums([]);
        return;
      }

      const cachedLibrary = await loadLibraryCache();
      if (cachedLibrary) {
        setMedia(cachedLibrary.items);
        setAlbums(cachedLibrary.albums);
        // The cached metadata is enough to render the app immediately.
        // The fresh gallery query continues below in the background.
        setLoadingLibrary(false);
      }

      const library = await loadPhotoLibrary();
      setMedia(library.items);
      setAlbums(library.albums);
      void saveLibraryCache(library.items, library.albums);
    } catch {
      showToast('Impossible de lire la galerie');
    } finally {
      setLoadingLibrary(false);
    }
  }, [showToast]);

  const requestAccess = useCallback(async () => {
    const permission = await requestLibraryPermission();
    const granted = permission.granted || permission.accessPrivileges === 'limited';
    setPermissionGranted(granted);
    setAccessMode(permission.accessPrivileges === 'limited' ? 'limited' : 'full');
    if (granted) {
      await refreshLibrary();
    } else if (!permission.canAskAgain) {
      await Linking.openSettings();
    }
  }, [refreshLibrary]);

  useEffect(() => {
    let cancelled = false;
    loadPersistedState().then((saved) => {
      if (cancelled) return;
      setState(saved);
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    void refreshLibrary();
  }, [ready, refreshLibrary]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      void savePersistedState(state);
    }, 240);
    return () => clearTimeout(timer);
  }, [ready, state]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active' && permissionGranted) {
        void refreshLibrary();
      } else if (status !== 'active' && ready) {
        void savePersistedState(state);
      }
    });
    return () => sub.remove();
  }, [permissionGranted, ready, refreshLibrary, state]);

  const visibleMedia = media;

  const albumsWithRemaining = useMemo<AlbumSummary[]>(() => {
    const isUndecided = (id: string) => !state.decisions[id] && !state.recentlyDeleted[id];
    return albums.map((album) => {
      const albumItems = visibleMedia.filter((item) =>
        album.isFavorites
          ? Boolean(item.isFavorite)
          : (item.albumIds ?? []).includes(album.id) || item.album === album.name
      );
      return {
        ...album,
        count: albumItems.length,
        remainingCount: albumItems.filter((item) => isUndecided(item.id)).length,
        coverItem: albumItems[0] ?? album.coverItem,
      };
    }).filter((album) => album.count > 0);
  }, [albums, visibleMedia, state.decisions, state.recentlyDeleted]);

  const activeSmartFilter: SmartFilterId =
    state.smartFilter ?? (state.sortScope === 'album' ? 'album' : 'all');

  const scopedMedia = useMemo(() => {
    const filtered = visibleMedia.filter((item) =>
      matchesSmartFilter(item, activeSmartFilter, state.selectedAlbum)
    );
    if (filtered.length > 0 || activeSmartFilter === 'all' || activeSmartFilter === 'shuffle') {
      return filtered;
    }
    return visibleMedia;
  }, [visibleMedia, activeSmartFilter, state.selectedAlbum]);

  const remainingMedia = useMemo(() => {
    const base = scopedMedia.filter(
      (item) => !state.decisions[item.id] && !state.recentlyDeleted[item.id]
    );
    if (state.sortOrder === 'random') {
      return deterministicShuffle(base, shuffleSeed);
    }
    return base;
  }, [scopedMedia, state.decisions, state.recentlyDeleted, state.sortOrder, shuffleSeed]);

  const trashMedia = useMemo(() => {
    return visibleMedia.filter(
      (item) => state.decisions[item.id] === 'trash' && !state.recentlyDeleted[item.id]
    );
  }, [visibleMedia, state.decisions, state.recentlyDeleted]);
  const trashCountRef = useRef(0);
  trashCountRef.current = trashMedia.length;

  const processedCount = useMemo(() => {
    return scopedMedia.filter(
      (item) => Boolean(state.decisions[item.id]) || Boolean(state.recentlyDeleted[item.id])
    ).length;
  }, [scopedMedia, state.decisions, state.recentlyDeleted]);

  const keptCount = useMemo(() => {
    return Object.entries(state.decisions).filter(
      ([id, decision]) => decision === 'keep' && !state.recentlyDeleted[id]
    ).length;
  }, [state.decisions, state.recentlyDeleted]);

  const trashBytes = useMemo(
    () => trashMedia.reduce((acc, item) => acc + item.sizeBytes, 0),
    [trashMedia]
  );

  const activeFilterLabel = useMemo(
    () => getSmartFilterLabel(activeSmartFilter, state.selectedAlbum),
    [activeSmartFilter, state.selectedAlbum]
  );

  const canUndo = useMemo(() => {
    return state.history.some((entry) => {
      if (state.recentlyDeleted[entry.mediaId] || !state.decisions[entry.mediaId]) return false;
      if (entry.decision === 'keep') return undoKeepCache.current.has(entry.mediaId) || media.some((m) => m.id === entry.mediaId);
      return true;
    });
  }, [state.history, state.recentlyDeleted, state.decisions, media]);

  const handleDecide = useCallback(
    (mediaId: string, decision: Decision) => {
      const item = media.find((m) => m.id === mediaId);
      if (item && decision === 'keep') {
        undoKeepCache.current.set(mediaId, item);
      }
      void Haptics.impactAsync(
        decision === 'trash'
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light
      );

      let shouldOpenReminder = false;
      setState((prev) => {
        const nextDecisions = { ...prev.decisions, [mediaId]: decision };
        const nextHistory = [
          ...prev.history.slice(-299),
          { mediaId, decision, decidedAt: new Date().toISOString() },
        ];
        if (decision === 'trash') {
          const alreadyTrash =
            prev.decisions[mediaId] === 'trash' && !prev.recentlyDeleted[mediaId];
          const nextTrashCount = trashCountRef.current + (alreadyTrash ? 0 : 1);
          if (
            prev.batchLimit > 0 &&
            nextTrashCount >= prev.batchLimit &&
            nextTrashCount % prev.batchLimit === 0 &&
            nextTrashCount !== prev.dismissedLimitAt
          ) {
            shouldOpenReminder = true;
          }
        }
        return {
          ...prev,
          decisions: nextDecisions,
          lastMediaId: mediaId,
          history: nextHistory,
        };
      });
      if (shouldOpenReminder) {
        setTimeout(() => setIsLimitModalOpen(true), 120);
      }
    },
    [media]
  );

  const handleUndo = useCallback(() => {
    const candidateHistory = [...state.history];
    while (candidateHistory.length > 0) {
      const candidate = candidateHistory.pop()!;
      if (state.recentlyDeleted[candidate.mediaId] || !state.decisions[candidate.mediaId]) {
        continue;
      }
      setState((prev) => {
        const nextDecisions = { ...prev.decisions };
        delete nextDecisions[candidate.mediaId];
        return {
          ...prev,
          decisions: nextDecisions,
          lastMediaId: candidate.mediaId,
          history: candidateHistory,
        };
      });
      showToast('Annulé');
      return;
    }
  }, [state.history, state.recentlyDeleted, state.decisions, showToast]);

  const handleRemoveFromTrash = useCallback(
    (mediaId: string) => {
      setState((prev) => ({
        ...prev,
        decisions: { ...prev.decisions, [mediaId]: 'keep' },
      }));
      showToast('Conservée · Retirée de l’app');
    },
    [showToast]
  );

  const handleRemoveManyFromTrash = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setState((prev) => {
        const nextDecisions = { ...prev.decisions };
        for (const id of ids) nextDecisions[id] = 'keep';
        return { ...prev, decisions: nextDecisions };
      });
      showToast(`${ids.length} conservée${ids.length > 1 ? 's' : ''}`);
    },
    [showToast]
  );

  const confirmDelete = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      try {
        await deleteLibraryAssets(ids);
        const now = new Date().toISOString();
        setMedia((prev) => prev.filter((item) => !ids.includes(item.id)));
        setState((prev) => {
          const nextDeleted = { ...prev.recentlyDeleted };
          for (const id of ids) nextDeleted[id] = now;
          return { ...prev, recentlyDeleted: nextDeleted, dismissedLimitAt: 0 };
        });
        showToast(
          ids.length === 1
            ? 'Placée dans Supprimées récemment'
            : `${ids.length} médias placés dans Supprimées récemment`
        );
      } catch {
        showToast('Suppression annulée');
      }
    },
    [showToast]
  );

  const handleChangeSortOrder = useCallback(
    (order: SortOrder) => {
      if (order === 'random') {
        setShuffleSeed((Date.now() % 100000) + Math.floor(Math.random() * 1000));
      }
      setState((prev) => ({ ...prev, sortOrder: order }));
      showToast(order === 'random' ? 'Ordre aléatoire' : 'Par ordre chronologique');
    },
    [showToast]
  );

  const handleSelectScope = useCallback((scope: SortScope, albumName: string | null) => {
    setState((prev) => ({
      ...prev,
      sortScope: scope,
      smartFilter: scope === 'album' ? 'album' : 'all',
      selectedAlbum: scope === 'album' ? albumName : null,
    }));
  }, []);

  const handleStartWithFilter = useCallback((filter: SmartFilterId, albumName?: string | null) => {
    if (filter === 'shuffle') {
      setShuffleSeed((Date.now() % 100000) + Math.floor(Math.random() * 1000));
    }
    setState((prev) => ({
      ...prev,
      smartFilter: filter,
      sortScope: filter === 'album' ? 'album' : 'all',
      selectedAlbum: filter === 'album' ? (albumName ?? null) : null,
      sortOrder:
        filter === 'shuffle'
          ? 'random'
          : prev.smartFilter === 'shuffle'
            ? 'chronological'
            : prev.sortOrder,
    }));
    setActiveScreen('swipe');
  }, []);

  const handleAccessPress = useCallback(async () => {
    if (accessMode === 'limited') {
      await openLimitedPicker();
      await refreshLibrary();
      return;
    }
    await Linking.openSettings();
  }, [accessMode, refreshLibrary]);

  const confirmReset = useCallback(async () => {
    setState((prev) => ({
      ...createInitialState(),
      themeMode: prev.themeMode,
      batchLimit: prev.batchLimit,
      sortOrder: prev.sortOrder,
    }));
    undoKeepCache.current.clear();
    setIsResetDialogOpen(false);
    setActiveScreen('home');
    showToast('Réinitialisé');
    await refreshLibrary();
  }, [refreshLibrary, showToast]);

  const value: KlypContextValue = {
    ready,
    loadingLibrary,
    permissionGranted,
    accessMode,
    state,
    media,
    albums: albumsWithRemaining,
    activeScreen,
    remainingMedia,
    trashMedia,
    scopedMedia,
    processedCount,
    keptCount,
    trashBytes,
    activeFilterLabel,
    canUndo,
    toast,
    isLimitModalOpen,
    isResetDialogOpen,
    setActiveScreen,
    requestAccess,
    refreshLibrary,
    handleDecide,
    handleUndo,
    handleRemoveFromTrash,
    handleRemoveManyFromTrash,
    confirmDelete,
    handleChangeSortOrder,
    handleSelectScope,
    handleStartWithFilter,
    handleThemeModeChange: (themeMode) => setState((prev) => ({ ...prev, themeMode })),
    handleBatchLimitChange: (batchLimit) =>
      setState((prev) => ({ ...prev, batchLimit, dismissedLimitAt: 0 })),
    handleAccessPress,
    dismissLimitModal: () => {
      setIsLimitModalOpen(false);
      setState((prev) => ({ ...prev, dismissedLimitAt: trashMedia.length }));
    },
    openResetDialog: () => setIsResetDialogOpen(true),
    closeResetDialog: () => setIsResetDialogOpen(false),
    confirmReset,
    showToast,
  };

  return <KlypContext.Provider value={value}>{children}</KlypContext.Provider>;
}

export function useKlyp() {
  const ctx = useContext(KlypContext);
  if (!ctx) throw new Error('useKlyp must be used within KlypProvider');
  return ctx;
}

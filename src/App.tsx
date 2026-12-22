import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Smartphone } from 'lucide-react';
import { BottomTabBar } from './components/BottomTabBar';
import { AlbumSummary, HomeScreen } from './components/HomeScreen';
import { ImportAlbumSheet } from './components/ImportAlbumSheet';
import { SwipeScreen } from './components/SwipeScreen';
import { SummaryScreen } from './components/SummaryScreen';
import { TopNav } from './components/TopNav';
import { TrashScreen } from './components/TrashScreen';
import {
  clearMediaBlobs,
  createInitialState,
  deleteMediaBlob,
  deleteMediaBlobs,
  hydrateImportedMedia,
  inferMimeType,
  loadPersistedState,
  probeVideoDuration,
  saveMediaBlob,
  saveMediaBlobsBatch,
  savePersistedState,
} from './lib/localStore';
import { getSmartFilterLabel, matchesSmartFilter } from './lib/smartFilters';
import {
  AccessMode,
  Decision,
  FAVORITES_ALBUM_NAME,
  formatBytes,
  MediaItem,
  PersistedState,
  ScreenId,
  SmartFilterId,
  SortOrder,
  SortScope,
  ThemeMode,
} from './types';

interface ToastState {
  id: number;
  message: string;
  position: 'top' | 'bottom';
}

const IMAGE_EXT_RE = /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp|tiff?|dng|svg)$/i;
const VIDEO_EXT_RE = /\.(mov|mp4|m4v|3gp|webm|mkv|avi)$/i;

function classifyMediaFile(file: File): 'photo' | 'video' | null {
  if (file.type.startsWith('image/')) return 'photo';
  if (file.type.startsWith('video/')) return 'video';
  // iOS Safari often leaves file.type empty for HEIC/HEIF/MOV/DNG
  if (IMAGE_EXT_RE.test(file.name)) return 'photo';
  if (VIDEO_EXT_RE.test(file.name)) return 'video';
  return null;
}

const MAX_KEPT_UNDO_CACHE = 10;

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

export default function App() {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [importedMedia, setImportedMedia] = useState<MediaItem[]>([]);
  const [isHydrating, setIsHydrating] = useState(() => state.importedMeta.length > 0);
  const [isImporting, setIsImporting] = useState(false);
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [playToggleSignal, setPlayToggleSignal] = useState(0);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const [isLimitModalOpen, setIsLimitModalOpen] = useState(false);
  const [pendingImportFiles, setPendingImportFiles] = useState<File[] | null>(null);
  const [lastImportAlbum, setLastImportAlbum] = useState<string>('Importées');
  const [shuffleSeed, setShuffleSeed] = useState(() => Date.now() % 100000);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const importedUrlsRef = useRef<string[]>([]);
  const keptUndoCacheRef = useRef<
    Map<string, { item: MediaItem; meta: Omit<MediaItem, 'src'> }>
  >(new Map());
  const removedRevisionRef = useRef<Map<string, number>>(new Map());
  const importedMediaRef = useRef<MediaItem[]>([]);
  const importedMetaRef = useRef<Omit<MediaItem, 'src'>[]>([]);

  useEffect(() => {
    importedMediaRef.current = importedMedia;
  }, [importedMedia]);

  useEffect(() => {
    importedMetaRef.current = state.importedMeta;
  }, [state.importedMeta]);

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    const applyTheme = (mode: ThemeMode) => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const resolved = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode;
      const bg = resolved === 'dark' ? '#091020' : '#f4f8ff';
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.backgroundColor = bg;
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) {
        meta.setAttribute('content', bg);
      }
    };

    applyTheme(state.themeMode);

    if (state.themeMode !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [state.themeMode]);

  useEffect(() => {
    try {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (type: string) => Promise<void>;
      };
      if (orientation && typeof orientation.lock === 'function') {
        void orientation.lock('portrait').catch(() => {
          // iOS Safari may ignore lock() in regular browser tabs; CSS overlay handles it
        });
      }
    } catch {
      // Ignore unsupported orientation lock APIs
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (state.importedMeta.length === 0) {
      setIsHydrating(false);
      return;
    }
    hydrateImportedMedia(state.importedMeta)
      .then((items) => {
        if (cancelled) {
          items.forEach((it) => URL.revokeObjectURL(it.src));
          return;
        }
        importedUrlsRef.current = items.map((it) => it.src);
        setImportedMedia(items);
        setIsHydrating(false);
      })
      .catch(() => {
        if (!cancelled) setIsHydrating(false);
      });
    return () => {
      cancelled = true;
    };
    // Hydrate once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      importedUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      keptUndoCacheRef.current.forEach((entry) => URL.revokeObjectURL(entry.item.src));
      keptUndoCacheRef.current.clear();
    };
  }, []);

  const showToast = useCallback((message: string, position: 'top' | 'bottom' = 'bottom') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), message, position });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2200);
  }, []);

  const allMedia = useMemo(() => {
    return [...importedMedia].sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
  }, [importedMedia]);

  const accessVisibleMedia = useMemo(() => {
    if (state.accessMode === 'full') return allMedia;
    return allMedia.filter((item) => item.inLimitedAccess !== false);
  }, [allMedia, state.accessMode]);

  const albums = useMemo<AlbumSummary[]>(() => {
    const isUndecided = (id: string) => !state.decisions[id] && !state.recentlyDeleted[id];

    const favoriteItems = accessVisibleMedia.filter((item) => Boolean(item.isFavorite));
    const map = new Map<string, AlbumSummary>();
    for (const item of accessVisibleMedia) {
      const name = item.album || 'Autres';
      if (name === FAVORITES_ALBUM_NAME && item.isFavorite) continue;
      const remaining = isUndecided(item.id) ? 1 : 0;
      const existing = map.get(name);
      if (existing) {
        existing.count += 1;
        existing.remainingCount = (existing.remainingCount ?? 0) + remaining;
      } else {
        map.set(name, { name, count: 1, remainingCount: remaining, coverItem: item });
      }
    }

    const sortedAlbums = Array.from(map.values()).sort((a, b) => b.count - a.count);

    if (favoriteItems.length > 0) {
      const favoritesRemaining = favoriteItems.filter((item) => isUndecided(item.id)).length;
      return [
        {
          name: FAVORITES_ALBUM_NAME,
          count: favoriteItems.length,
          remainingCount: favoritesRemaining,
          coverItem: favoriteItems[0],
          isFavorites: true,
        },
        ...sortedAlbums,
      ];
    }

    return sortedAlbums;
  }, [accessVisibleMedia, state.decisions, state.recentlyDeleted]);

  const activeSmartFilter: SmartFilterId = state.smartFilter ?? (state.sortScope === 'album' ? 'album' : 'all');

  // If the currently selected album has no remaining items in the app, fall back cleanly to all
  useEffect(() => {
    if (isHydrating) return;
    if (state.sortScope !== 'album' || !state.selectedAlbum) return;
    const stillHasAlbum = albums.some((a) => a.name === state.selectedAlbum);
    if (!stillHasAlbum) {
      setState((prev) =>
        prev.sortScope === 'album' && prev.selectedAlbum === state.selectedAlbum
          ? { ...prev, sortScope: 'all', smartFilter: 'all', selectedAlbum: null }
          : prev
      );
    }
  }, [isHydrating, albums, state.sortScope, state.selectedAlbum]);

  const scopedMedia = useMemo(() => {
    const filtered = accessVisibleMedia.filter((item) =>
      matchesSmartFilter(item, activeSmartFilter, state.selectedAlbum)
    );
    if (filtered.length > 0 || activeSmartFilter === 'all' || activeSmartFilter === 'shuffle') {
      return filtered;
    }
    return accessVisibleMedia;
  }, [accessVisibleMedia, activeSmartFilter, state.selectedAlbum]);

  const activeFilterLabel = useMemo(
    () => getSmartFilterLabel(activeSmartFilter, state.selectedAlbum),
    [activeSmartFilter, state.selectedAlbum]
  );

  const remainingMedia = useMemo(() => {
    const base = scopedMedia.filter(
      (item) => !state.decisions[item.id] && !state.recentlyDeleted[item.id]
    );
    if (state.sortOrder === 'random') {
      return deterministicShuffle(base, shuffleSeed);
    }
    return base;
  }, [scopedMedia, state.decisions, state.recentlyDeleted, state.sortOrder, shuffleSeed]);

  const currentMedia = remainingMedia[0] ?? null;
  const upcomingMedia = useMemo(() => remainingMedia.slice(1), [remainingMedia]);

  const trashMedia = useMemo(() => {
    return accessVisibleMedia.filter(
      (item) => state.decisions[item.id] === 'trash' && !state.recentlyDeleted[item.id]
    );
  }, [accessVisibleMedia, state.decisions, state.recentlyDeleted]);

  const processedCount = useMemo(() => {
    return scopedMedia.filter(
      (item) => Boolean(state.decisions[item.id]) || Boolean(state.recentlyDeleted[item.id])
    ).length;
  }, [scopedMedia, state.decisions, state.recentlyDeleted]);

  const trashBytes = useMemo(
    () => trashMedia.reduce((acc, item) => acc + item.sizeBytes, 0),
    [trashMedia]
  );

  const stashKeptForUndo = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const idSet = new Set(ids);
    const itemsToRemove = importedMediaRef.current.filter((m) => idSet.has(m.id));
    const metaById = new Map(importedMetaRef.current.map((m) => [m.id, m]));

    for (const item of itemsToRemove) {
      const meta = metaById.get(item.id);
      removedRevisionRef.current.set(item.id, (removedRevisionRef.current.get(item.id) ?? 0) + 1);
      if (meta) {
        keptUndoCacheRef.current.delete(item.id);
        keptUndoCacheRef.current.set(item.id, { item, meta });
      }
      // Prevent double-revoke when app unmounts later; undo cache owns this URL now
      importedUrlsRef.current = importedUrlsRef.current.filter((u) => u !== item.src);
    }

    // Update refs synchronously so rapid back-to-back taps never read stale lists
    importedMediaRef.current = importedMediaRef.current.filter((m) => !idSet.has(m.id));
    importedMetaRef.current = importedMetaRef.current.filter((m) => !idSet.has(m.id));

    while (keptUndoCacheRef.current.size > MAX_KEPT_UNDO_CACHE) {
      const oldestKey = keptUndoCacheRef.current.keys().next().value;
      if (!oldestKey) break;
      const oldest = keptUndoCacheRef.current.get(oldestKey);
      keptUndoCacheRef.current.delete(oldestKey);
      if (oldest) {
        const urlToRevoke = oldest.item.src;
        // Delay revoke slightly so any active flying swipe card animation finishes cleanly
        window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 800);
      }
    }
  }, []);

  const handleDecide = useCallback(
    (mediaId: string, decision: Decision) => {
      if (decision === 'keep') {
        stashKeptForUndo([mediaId]);
        setImportedMedia((prev) => prev.filter((item) => item.id !== mediaId));
        void deleteMediaBlob(mediaId);
      }

      let shouldOpenReminder = false;
      setState((prev) => {
        const nextDecisions = { ...prev.decisions, [mediaId]: decision };
        const nextImportedMeta =
          decision === 'keep'
            ? prev.importedMeta.filter((m) => m.id !== mediaId)
            : prev.importedMeta;
        const nextHistory = [
          ...prev.history.slice(-299),
          { mediaId, decision, decidedAt: new Date().toISOString() },
        ];

        if (decision === 'trash') {
          const nextTrashCount = accessVisibleMedia.filter(
            (item) => nextDecisions[item.id] === 'trash' && !prev.recentlyDeleted[item.id]
          ).length;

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
          importedMeta: nextImportedMeta,
          lastMediaId: mediaId,
          history: nextHistory,
        };
      });

      if (shouldOpenReminder) {
        window.setTimeout(() => setIsLimitModalOpen(true), 120);
      }
    },
    [accessVisibleMedia, stashKeptForUndo]
  );

  const handleDismissLimitModal = useCallback(() => {
    setIsLimitModalOpen(false);
    setState((prev) => ({ ...prev, dismissedLimitAt: trashMedia.length }));
  }, [trashMedia.length]);

  const handleBatchLimitChange = useCallback((limit: number) => {
    setState((prev) => ({ ...prev, batchLimit: limit, dismissedLimitAt: 0 }));
  }, []);

  const handleChangeSortOrder = useCallback(
    (order: SortOrder) => {
      if (order === 'random') {
        setShuffleSeed((Date.now() % 100000) + Math.floor(Math.random() * 1000));
      }
      setState((prev) => ({ ...prev, sortOrder: order }));
      showToast(order === 'random' ? 'Ordre aléatoire' : 'Par ordre chronologique', 'top');
    },
    [showToast]
  );

  const handleSelectScope = useCallback(
    (scope: SortScope, albumName: string | null) => {
      setState((prev) => ({
        ...prev,
        sortScope: scope,
        smartFilter: scope === 'album' ? 'album' : 'all',
        selectedAlbum: scope === 'album' ? albumName : null,
      }));
      if (scope === 'all') {
        showToast('Toutes les photos', 'top');
      } else if (albumName) {
        showToast(`Album : ${albumName}`, 'top');
      }
    },
    [showToast]
  );

  const handleStartWithFilter = useCallback(
    (filter: SmartFilterId, albumName?: string | null) => {
      const nextAlbum = filter === 'album' ? (albumName ?? null) : null;
      if (filter === 'shuffle') {
        setShuffleSeed((Date.now() % 100000) + Math.floor(Math.random() * 1000));
      }
      setState((prev) => ({
        ...prev,
        smartFilter: filter,
        sortScope: filter === 'album' ? 'album' : 'all',
        selectedAlbum: nextAlbum,
        sortOrder:
          filter === 'shuffle'
            ? 'random'
            : prev.smartFilter === 'shuffle'
              ? 'chronological'
              : prev.sortOrder,
      }));
      setActiveScreen('swipe');
    },
    []
  );

  const handleUndo = useCallback(() => {
    let undoneEntry: { mediaId: string; decision: Decision } | null = null;
    let restoredMeta: Omit<MediaItem, 'src'> | null = null;

    const candidateHistory = [...state.history];
    while (candidateHistory.length > 0) {
      const candidate = candidateHistory.pop()!;
      if (state.recentlyDeleted[candidate.mediaId] || !state.decisions[candidate.mediaId]) {
        continue;
      }
      if (candidate.decision === 'keep') {
        const cached = keptUndoCacheRef.current.get(candidate.mediaId);
        if (!cached) continue;
        keptUndoCacheRef.current.delete(candidate.mediaId);
        restoredMeta = cached.meta;
        const restoreRev = (removedRevisionRef.current.get(candidate.mediaId) ?? 0) + 1;
        removedRevisionRef.current.set(candidate.mediaId, restoreRev);
        importedUrlsRef.current.push(cached.item.src);
        importedMediaRef.current = [
          cached.item,
          ...importedMediaRef.current.filter((i) => i.id !== cached.item.id),
        ];
        importedMetaRef.current = [
          cached.meta,
          ...importedMetaRef.current.filter((m) => m.id !== cached.meta.id),
        ];
        setImportedMedia((prev) => [cached.item, ...prev.filter((i) => i.id !== cached.item.id)]);
        // Re-persist blob to IndexedDB only if the item was not immediately re-kept
        void fetch(cached.item.src)
          .then((res) => res.blob())
          .then((blob) => {
            if (removedRevisionRef.current.get(cached.item.id) !== restoreRev) return;
            return saveMediaBlob(cached.item.id, blob, cached.item.filename);
          })
          .catch(() => {
            // Keep session copy intact even if re-save fails
          });
      }
      undoneEntry = { mediaId: candidate.mediaId, decision: candidate.decision };
      break;
    }

    if (!undoneEntry) return;
    const { mediaId } = undoneEntry;
    setState((prev) => {
      const nextDecisions = { ...prev.decisions };
      delete nextDecisions[mediaId];
      const nextImportedMeta =
        restoredMeta && !prev.importedMeta.some((m) => m.id === restoredMeta!.id)
          ? [restoredMeta, ...prev.importedMeta]
          : prev.importedMeta;
      return {
        ...prev,
        decisions: nextDecisions,
        importedMeta: nextImportedMeta,
        lastMediaId: mediaId,
        history: candidateHistory,
      };
    });
    showToast('Annulé', activeScreen === 'swipe' ? 'top' : 'bottom');
  }, [state.history, state.recentlyDeleted, state.decisions, showToast, activeScreen]);

  const handleRemoveFromTrash = useCallback(
    (mediaId: string) => {
      stashKeptForUndo([mediaId]);
      setImportedMedia((prev) => prev.filter((item) => item.id !== mediaId));
      void deleteMediaBlob(mediaId);
      setState((prev) => ({
        ...prev,
        decisions: { ...prev.decisions, [mediaId]: 'keep' },
        importedMeta: prev.importedMeta.filter((m) => m.id !== mediaId),
      }));
      showToast('Conservée · Retirée de l’app');
    },
    [stashKeptForUndo, showToast]
  );

  const handleRemoveManyFromTrash = useCallback(
    (mediaIds: string[]) => {
      if (mediaIds.length === 0) return;
      const idSet = new Set(mediaIds);
      stashKeptForUndo(mediaIds);
      setImportedMedia((prev) => prev.filter((item) => !idSet.has(item.id)));
      void deleteMediaBlobs(mediaIds);
      setState((prev) => {
        const nextDecisions = { ...prev.decisions };
        for (const id of mediaIds) nextDecisions[id] = 'keep';
        return {
          ...prev,
          decisions: nextDecisions,
          importedMeta: prev.importedMeta.filter((m) => !idSet.has(m.id)),
        };
      });
      showToast(
        `${mediaIds.length} conservée${mediaIds.length > 1 ? 's' : ''} · Retirée${mediaIds.length > 1 ? 's' : ''}`
      );
    },
    [stashKeptForUndo, showToast]
  );

  const handleConfirmDeleteSingle = useCallback(
    (mediaId: string, shortcutTriggered: boolean) => {
      const now = new Date().toISOString();
      setState((prev) => ({
        ...prev,
        recentlyDeleted: { ...prev.recentlyDeleted, [mediaId]: now },
      }));
      showToast(
        shortcutTriggered ? 'Raccourci iPhone lancé' : 'Liste copiée · Supprimée',
        'top'
      );
    },
    [showToast]
  );

  const handleConfirmDeleteMany = useCallback(
    (mediaIds: string[], shortcutTriggered: boolean) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const nextDeleted = { ...prev.recentlyDeleted };
        for (const id of mediaIds) nextDeleted[id] = now;
        return { ...prev, recentlyDeleted: nextDeleted, dismissedLimitAt: 0 };
      });
      showToast(
        shortcutTriggered
          ? `Raccourci lancé (${mediaIds.length})`
          : `${mediaIds.length} supprimée${mediaIds.length > 1 ? 's' : ''} · Liste copiée`,
        'top'
      );
    },
    [showToast]
  );

  const handleConfirmDeleteAll = useCallback(
    (shortcutTriggered: boolean) => {
      const now = new Date().toISOString();
      const count = trashMedia.length;
      setState((prev) => {
        const nextDeleted = { ...prev.recentlyDeleted };
        for (const item of trashMedia) nextDeleted[item.id] = now;
        return { ...prev, recentlyDeleted: nextDeleted, dismissedLimitAt: 0 };
      });
      showToast(
        shortcutTriggered
          ? `Raccourci lancé (${count})`
          : `Corbeille vidée (${count}) · Liste copiée`,
        'top'
      );
    },
    [trashMedia, showToast]
  );

  const handleAccessModeChange = useCallback((mode: AccessMode) => {
    setState((prev) => ({ ...prev, accessMode: mode }));
  }, []);

  const handleThemeModeChange = useCallback((themeMode: ThemeMode) => {
    setState((prev) => ({ ...prev, themeMode }));
  }, []);

  const handleOpenGalleryAlbumHint = useCallback(() => {
    showToast('Dans Photos, touche « Albums » puis sélectionne tout', 'top');
  }, [showToast]);

  const handleQueueImportFiles = useCallback(
    (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((file) => classifyMediaFile(file) !== null);
      if (files.length === 0) {
        showToast('Aucune image ou vidéo détectée', 'top');
        return;
      }
      setPendingImportFiles(files);
    },
    [showToast]
  );

  const handleConfirmImportToAlbum = useCallback(
    (albumName: string) => {
      const files = pendingImportFiles;
      if (!files || files.length === 0) return;

      const cleanAlbum = albumName.trim() || 'Importées';
      const markAsFavorite = cleanAlbum === FAVORITES_ALBUM_NAME;

      setIsImporting(true);
      try {
        const existingKeys = new Set([
          ...importedMediaRef.current.map((m) => `${m.filename}|${m.sizeBytes}|${m.capturedAt}`),
          ...importedMetaRef.current.map((m) => `${m.filename}|${m.sizeBytes}|${m.capturedAt}`),
        ]);
        const newItems: MediaItem[] = [];
        const newMetaList: Omit<MediaItem, 'src'>[] = [];
        const batchEntries: { id: string; blob: Blob; filename: string }[] = [];
        const videoProbes: { id: string; url: string }[] = [];
        const baseTs = Date.now();

        for (let i = 0; i < files.length; i += 1) {
          const file = files[i];
          const mediaType = classifyMediaFile(file);
          if (!mediaType) continue;

          const capturedAt = new Date(file.lastModified || baseTs).toISOString();
          const dedupeKey = `${file.name}|${file.size}|${capturedAt}`;
          if (existingKeys.has(dedupeKey)) continue;
          existingKeys.add(dedupeKey);

          const id = `imp-${baseTs}-${i}-${Math.random().toString(36).slice(2, 7)}`;
          const mimeType = inferMimeType(file.name, file.type);
          const blob =
            file.type && file.type !== 'application/octet-stream'
              ? file
              : new Blob([file], { type: mimeType });
          const objectUrl = URL.createObjectURL(blob);
          importedUrlsRef.current.push(objectUrl);

          if (mediaType === 'video') {
            videoProbes.push({ id, url: objectUrl });
          }

          const meta: Omit<MediaItem, 'src'> = {
            id,
            filename: file.name,
            type: mediaType,
            capturedAt,
            sizeBytes: file.size,
            album: cleanAlbum,
            isFavorite: markAsFavorite || undefined,
            isUserImported: true,
            inLimitedAccess: true,
          };

          batchEntries.push({ id, blob, filename: file.name });
          newMetaList.push(meta);
          newItems.push({ ...meta, src: objectUrl });
        }

        // Show imported media IMMEDIATELY without waiting for IndexedDB or video metadata
        setPendingImportFiles(null);
        setIsImporting(false);

        if (newItems.length === 0) {
          showToast('Déjà importées', 'top');
          return;
        }

        importedMediaRef.current = [...newItems, ...importedMediaRef.current];
        importedMetaRef.current = [...newMetaList, ...importedMetaRef.current];
        setImportedMedia((prev) => [...newItems, ...prev]);
        setLastImportAlbum(cleanAlbum);
        setState((prev) => ({
          ...prev,
          importedMeta: [...newMetaList, ...prev.importedMeta],
          sortScope: 'album',
          smartFilter: 'album',
          selectedAlbum: cleanAlbum,
        }));
        showToast(`${newItems.length} média${newItems.length > 1 ? 's' : ''} → ${cleanAlbum}`, 'top');

        // Persist all files in ONE background IndexedDB transaction
        void saveMediaBlobsBatch(batchEntries).then((saved) => {
          if (!saved) {
            showToast('Ajouté en mémoire session (stockage plein)', 'top');
          }
        });

        // Probe video durations asynchronously without blocking UI
        if (videoProbes.length > 0) {
          for (const probe of videoProbes) {
            void probeVideoDuration(probe.url)
              .then((durationSec) => {
                if (!durationSec) return;
                setImportedMedia((prev) =>
                  prev.map((m) => (m.id === probe.id ? { ...m, durationSec } : m))
                );
                setState((prev) => ({
                  ...prev,
                  importedMeta: prev.importedMeta.map((m) =>
                    m.id === probe.id ? { ...m, durationSec } : m
                  ),
                }));
              })
              .catch(() => {
                // Ignore duration probe errors
              });
          }
        }
      } catch {
        setIsImporting(false);
        setPendingImportFiles(null);
        showToast('Erreur d’importation sur cet appareil', 'top');
      }
    },
    [pendingImportFiles, showToast]
  );

  const handleConfirmReset = useCallback(async () => {
    await clearMediaBlobs();
    importedUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    importedUrlsRef.current = [];
    keptUndoCacheRef.current.forEach((entry) => URL.revokeObjectURL(entry.item.src));
    keptUndoCacheRef.current.clear();
    setImportedMedia([]);
    setState((prev) => ({
      ...createInitialState(),
      accessMode: prev.accessMode,
      batchLimit: prev.batchLimit,
      sortOrder: prev.sortOrder,
      themeMode: prev.themeMode,
    }));
    setIsResetDialogOpen(false);
    setActiveScreen('home');
    showToast('Réinitialisé', 'top');
  }, [showToast]);

  useEffect(() => {
    if (activeScreen !== 'swipe' || isLimitModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('photoswipe:trigger-decision', { detail: 'trash' }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('photoswipe:trigger-decision', { detail: 'keep' }));
      } else if (e.key === 'z' || e.key === 'Z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === ' ' && currentMedia?.type === 'video') {
        e.preventDefault();
        setPlayToggleSignal((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeScreen, isLimitModalOpen, handleUndo, currentMedia]);

  const keptCount = useMemo(() => {
    return Object.entries(state.decisions).filter(
      ([id, decision]) => decision === 'keep' && !state.recentlyDeleted[id]
    ).length;
  }, [state.decisions, state.recentlyDeleted]);

  const canUndo = useMemo(() => {
    return state.history.some((entry) => {
      if (state.recentlyDeleted[entry.mediaId] || !state.decisions[entry.mediaId]) return false;
      if (entry.decision === 'keep') return keptUndoCacheRef.current.has(entry.mediaId);
      return true;
    });
  }, [state.history, state.recentlyDeleted, state.decisions]);

  return (
    <div className="min-h-dvh w-full ios-aurora-outer flex justify-center">
      {/* Phone-only native iOS shell sized for iPhone 12 Pro Max (428 × 926) */}
      <div className="relative h-dvh w-full max-w-[428px] ios-aurora-bg text-slate-900 flex flex-col overflow-hidden shadow-[0_0_64px_rgba(30,64,132,0.14)]">
        {/* Diagonal violet gradient bubbles with soft relief behind transparent glass controls */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          {/* Top-left cluster */}
          <div className="bg-orb-relief bg-orb-tl-main absolute -top-[42px] -left-[44px] h-[146px] w-[146px]" />
          <div className="bg-orb-relief bg-orb-tl-mist absolute top-[6px] left-[86px] h-[54px] w-[54px]" />
          <div className="bg-orb-relief bg-orb-tl-sub absolute top-[94px] -left-[22px] h-[72px] w-[72px]" />

          {/* Bottom-right cluster (compact balanced scale) */}
          <div className="bg-orb-relief bg-orb-br-sub absolute bottom-[126px] -right-[18px] h-[68px] w-[68px]" />
          <div className="bg-orb-relief bg-orb-br-main absolute -bottom-[38px] -right-[38px] h-[164px] w-[164px]" />
        </div>

        <TopNav activeScreen={activeScreen} />

        <main className="relative z-30 flex-1 min-h-0 flex flex-col overflow-hidden">
          {activeScreen === 'home' && (
            <HomeScreen
              totalAvailable={scopedMedia.length}
              totalLibraryCount={allMedia.length}
              isHydrating={isHydrating}
              isImporting={isImporting}
              processedCount={processedCount}
              trashCount={trashMedia.length}
              remainingMedia={remainingMedia}
              albums={albums}
              sortScope={state.sortScope}
              selectedAlbum={state.selectedAlbum}
              activeFilterLabel={activeFilterLabel}
              accessMode={state.accessMode}
              batchLimit={state.batchLimit}
              themeMode={state.themeMode}
              onThemeModeChange={handleThemeModeChange}
              onBatchLimitChange={handleBatchLimitChange}
              onAccessModeChange={handleAccessModeChange}
              onSelectScope={handleSelectScope}
              onStartWithFilter={handleStartWithFilter}
              onImportFiles={handleQueueImportFiles}
              onOpenGalleryAlbumHint={handleOpenGalleryAlbumHint}
              onStartSorting={() => setActiveScreen('swipe')}
              onNavigate={setActiveScreen}
            />
          )}

          {activeScreen === 'swipe' && (
            <SwipeScreen
              currentMedia={currentMedia}
              upcomingMedia={upcomingMedia}
              accessVisibleMedia={accessVisibleMedia}
              totalAvailable={scopedMedia.length}
              totalLibraryCount={accessVisibleMedia.length}
              totalLibraryRemaining={
                accessVisibleMedia.filter(
                  (item) => !state.decisions[item.id] && !state.recentlyDeleted[item.id]
                ).length
              }
              processedCount={processedCount}
              trashCount={trashMedia.length}
              batchLimit={state.batchLimit}
              sortOrder={state.sortOrder}
              sortScope={state.sortScope}
              selectedAlbum={state.selectedAlbum}
              activeFilterLabel={activeFilterLabel}
              albums={albums}
              canUndo={canUndo}
              playToggleSignal={playToggleSignal}
              onChangeSortOrder={handleChangeSortOrder}
              onSelectScope={handleSelectScope}
              onStartWithFilter={handleStartWithFilter}
              onImportFiles={handleQueueImportFiles}
              onOpenGalleryAlbumHint={handleOpenGalleryAlbumHint}
              onDecide={handleDecide}
              onUndo={handleUndo}
              onNavigate={setActiveScreen}
              onResetSession={() => setIsResetDialogOpen(true)}
            />
          )}

          {activeScreen === 'trash' && (
            <TrashScreen
              trashMedia={trashMedia}
              batchLimit={state.batchLimit}
              onRemoveFromTrash={handleRemoveFromTrash}
              onRemoveManyFromTrash={handleRemoveManyFromTrash}
              onConfirmDeleteAll={handleConfirmDeleteAll}
              onConfirmDeleteMany={handleConfirmDeleteMany}
              onConfirmDeleteSingle={handleConfirmDeleteSingle}
              onNavigate={setActiveScreen}
            />
          )}

          {activeScreen === 'summary' && (
            <SummaryScreen
              visibleMedia={accessVisibleMedia}
              keptCount={keptCount}
              decisions={state.decisions}
              recentlyDeleted={state.recentlyDeleted}
              onNavigate={setActiveScreen}
              onResetSession={() => setIsResetDialogOpen(true)}
            />
          )}
        </main>

        <BottomTabBar activeScreen={activeScreen} onNavigate={setActiveScreen} />

        {/* Batch Limit Reminder — Clear Transparent Liquid Glass Sheet */}
        {isLimitModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Vider la corbeille"
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/28 p-3 pb-safe backdrop-blur-[4px] animate-fade-in"
            onClick={handleDismissLimitModal}
          >
            <div
              className="w-full max-w-[398px] flex flex-col gap-2 animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="ios-sheet-glass rounded-2xl overflow-hidden text-center shadow-[0_20px_50px_rgba(15,34,62,0.22)]"
              >
                <div className="px-4 py-4 border-b border-white/40">
                  <p className="text-[14px] font-semibold text-slate-900">
                    {trashMedia.length} photos en corbeille
                  </p>
                  <p className="mt-0.5 text-[12px] text-slate-600 tabular-nums">
                    {formatBytes(trashBytes)} prêts à vérifier
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsLimitModalOpen(false);
                    setActiveScreen('trash');
                  }}
                  className="min-h-[52px] w-full text-[17px] font-semibold text-[#007AFF] active:bg-white/20"
                >
                  Ouvrir la corbeille
                </button>
              </div>
              <button
                type="button"
                onClick={handleDismissLimitModal}
                className="ios-liquid-bubble min-h-[52px] w-full rounded-2xl text-[17px] font-semibold text-slate-900 active:scale-[0.99]"
              >
                Continuer
              </button>
            </div>
          </div>
        )}

        {/* Reset Session — Clear Transparent Liquid Glass Sheet */}
        {isResetDialogOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Réinitialiser"
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/28 p-3 pb-safe backdrop-blur-[4px] animate-fade-in"
            onClick={() => setIsResetDialogOpen(false)}
          >
            <div
              className="w-full max-w-[398px] flex flex-col gap-2 animate-sheet-up"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="ios-sheet-glass rounded-2xl overflow-hidden text-center shadow-[0_20px_50px_rgba(15,34,62,0.22)]"
              >
                <div className="px-4 py-3.5 border-b border-white/40">
                  <p className="text-[13px] font-semibold text-slate-600">
                    Réinitialiser le tri ?
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[52px] w-full text-[17px] font-semibold text-[#FF3B30] active:bg-white/20"
                >
                  Réinitialiser
                </button>
              </div>
              <button
                type="button"
                onClick={() => setIsResetDialogOpen(false)}
                className="ios-liquid-bubble min-h-[52px] w-full rounded-2xl text-[17px] font-semibold text-[#007AFF] active:scale-[0.99]"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Album Assignment Sheet after selecting files */}
        {pendingImportFiles && (
          <ImportAlbumSheet
            fileCount={pendingImportFiles.length}
            existingAlbums={albums.map((a) => a.name)}
            defaultAlbum={lastImportAlbum}
            isImporting={isImporting}
            onConfirm={handleConfirmImportToAlbum}
            onCancel={() => {
              setPendingImportFiles(null);
            }}
          />
        )}

        {/* Minimal Transparent Liquid Glass Toast (top for dice/album/swipe, bottom otherwise) */}
        {toast && (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            className={`pointer-events-none fixed left-1/2 z-40 max-w-[calc(100%-2rem)] rounded-2xl ios-glass px-4 py-2 text-center text-[12px] font-semibold leading-snug text-slate-900 ${
              toast.position === 'top'
                ? 'top-[calc(env(safe-area-inset-top,0px)+58px)] animate-toast-down'
                : 'bottom-[90px] -translate-x-1/2 animate-sheet-up'
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>

      {/* Portrait-only lock overlay when mobile device rotates to landscape */}
      <div
        role="alert"
        aria-live="assertive"
        className="portrait-lock-overlay fixed inset-0 z-[100] flex-col items-center justify-center gap-4 ios-aurora-bg px-8 text-center text-slate-900"
      >
        <div className="ios-liquid-bubble flex h-16 w-16 items-center justify-center rounded-full text-[#007AFF]">
          <Smartphone className="h-8 w-8" strokeWidth={1.9} />
        </div>
        <p className="text-[19px] font-bold">Mode portrait uniquement</p>
        <p className="text-[14px] text-slate-600 max-w-[260px]">
          Remets ton téléphone à la verticale pour continuer à trier sur Klyp.
        </p>
      </div>
    </div>
  );
}

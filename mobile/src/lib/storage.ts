import AsyncStorage from '@react-native-async-storage/async-storage';
import { AlbumSummary, BATCH_LIMIT_OPTIONS, MediaItem, PersistedState, ThemeMode } from '../types';

const STORAGE_KEY = 'klyp_state_v1';
const LIBRARY_CACHE_KEY = 'klyp_library_cache_v1';

export interface LibraryCache {
  items: MediaItem[];
  albums: AlbumSummary[];
  savedAt: string;
}

export function createInitialState(): PersistedState {
  return {
    version: 1,
    decisions: {},
    recentlyDeleted: {},
    history: [],
    lastMediaId: null,
    sortOrder: 'chronological',
    sortScope: 'all',
    smartFilter: 'all',
    selectedAlbum: null,
    themeMode: 'system',
    batchLimit: 50,
    dismissedLimitAt: 0,
    updatedAt: new Date().toISOString(),
  };
}

export async function loadPersistedState(): Promise<PersistedState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const validLimits: readonly number[] = BATCH_LIMIT_OPTIONS;
    const batchLimit =
      typeof parsed.batchLimit === 'number' && validLimits.includes(parsed.batchLimit)
        ? parsed.batchLimit
        : 50;

    return {
      version: 1,
      decisions: parsed.decisions && typeof parsed.decisions === 'object' ? parsed.decisions : {},
      recentlyDeleted:
        parsed.recentlyDeleted && typeof parsed.recentlyDeleted === 'object'
          ? parsed.recentlyDeleted
          : {},
      history: Array.isArray(parsed.history) ? parsed.history : [],
      lastMediaId: typeof parsed.lastMediaId === 'string' ? parsed.lastMediaId : null,
      sortOrder: parsed.sortOrder === 'random' ? 'random' : 'chronological',
      sortScope: parsed.sortScope === 'album' ? 'album' : 'all',
      smartFilter: typeof parsed.smartFilter === 'string' ? parsed.smartFilter : 'all',
      selectedAlbum: typeof parsed.selectedAlbum === 'string' ? parsed.selectedAlbum : null,
      themeMode: (parsed.themeMode === 'light' ||
      parsed.themeMode === 'dark' ||
      parsed.themeMode === 'system'
        ? parsed.themeMode
        : 'system') as ThemeMode,
      batchLimit,
      dismissedLimitAt:
        typeof parsed.dismissedLimitAt === 'number' ? parsed.dismissedLimitAt : 0,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createInitialState();
  }
}

export async function savePersistedState(state: PersistedState): Promise<void> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

export async function loadLibraryCache(): Promise<LibraryCache | null> {
  try {
    const raw = await AsyncStorage.getItem(LIBRARY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LibraryCache>;
    if (!Array.isArray(parsed.items) || !Array.isArray(parsed.albums)) return null;
    return {
      items: parsed.items as MediaItem[],
      albums: parsed.albums as AlbumSummary[],
      savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date(0).toISOString(),
    };
  } catch {
    return null;
  }
}

export async function saveLibraryCache(items: MediaItem[], albums: AlbumSummary[]): Promise<void> {
  try {
    await AsyncStorage.setItem(
      LIBRARY_CACHE_KEY,
      JSON.stringify({ items, albums, savedAt: new Date().toISOString() } satisfies LibraryCache)
    );
  } catch {
    // Ignore cache errors; the gallery can still be loaded normally.
  }
}

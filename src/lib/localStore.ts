import { BATCH_LIMIT_OPTIONS, MediaItem, PersistedState, ThemeMode } from '../types';

const STORAGE_KEY = 'photoswipe_state_v2';
const IDB_NAME = 'photoswipe_local_db';
const IDB_STORE = 'media_blobs';
const IDB_VERSION = 1;

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  heif: 'image/heif',
  avif: 'image/avif',
  bmp: 'image/bmp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  dng: 'image/x-adobe-dng',
  svg: 'image/svg+xml',
  mov: 'video/quicktime',
  mp4: 'video/mp4',
  m4v: 'video/x-m4v',
  '3gp': 'video/3gpp',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
  avi: 'video/x-msvideo',
};

export function inferMimeType(filename: string, fallbackType?: string): string {
  if (fallbackType && fallbackType !== 'application/octet-stream') return fallbackType;
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  return EXT_TO_MIME[ext] || fallbackType || 'application/octet-stream';
}

export function createInitialState(): PersistedState {
  return {
    version: 2,
    decisions: {},
    recentlyDeleted: {},
    history: [],
    lastMediaId: null,
    accessMode: 'full',
    sortOrder: 'chronological',
    sortScope: 'all',
    smartFilter: 'all',
    selectedAlbum: null,
    themeMode: 'system',
    batchLimit: 50,
    dismissedLimitAt: 0,
    importedMeta: [],
    updatedAt: new Date().toISOString(),
  };
}

export function loadPersistedState(): PersistedState {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('photoswipe_state_v1');
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const validLimits: readonly number[] = BATCH_LIMIT_OPTIONS;
    const batchLimit =
      typeof parsed.batchLimit === 'number' && validLimits.includes(parsed.batchLimit)
        ? parsed.batchLimit
        : 50;

    return {
      version: 2,
      decisions: parsed.decisions && typeof parsed.decisions === 'object' ? parsed.decisions : {},
      recentlyDeleted:
        parsed.recentlyDeleted && typeof parsed.recentlyDeleted === 'object'
          ? parsed.recentlyDeleted
          : {},
      history: Array.isArray(parsed.history) ? parsed.history : [],
      lastMediaId: typeof parsed.lastMediaId === 'string' ? parsed.lastMediaId : null,
      accessMode: parsed.accessMode === 'limited' ? 'limited' : 'full',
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
      importedMeta: Array.isArray(parsed.importedMeta) ? parsed.importedMeta : [],
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return createInitialState();
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    const payload: PersistedState = {
      ...state,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB non disponible'));
      return;
    }
    const timer = window.setTimeout(() => reject(new Error('IndexedDB timeout')), 2500);
    try {
      const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        window.clearTimeout(timer);
        resolve(req.result);
      };
      req.onerror = () => {
        window.clearTimeout(timer);
        reject(req.error ?? new Error('Erreur IndexedDB'));
      };
      req.onblocked = () => {
        window.clearTimeout(timer);
        reject(new Error('IndexedDB bloqué'));
      };
    } catch (err) {
      window.clearTimeout(timer);
      reject(err);
    }
  });
}

export async function saveMediaBlob(
  id: string,
  blob: Blob,
  filename?: string
): Promise<boolean> {
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDB();
    // Wrap File as plain Blob with a valid MIME type for iOS WebKit IndexedDB compatibility
    const resolvedType = filename
      ? inferMimeType(filename, blob.type)
      : blob.type || 'application/octet-stream';
    const safeBlob = new Blob([blob], { type: resolvedType });
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('Save timeout')), 3000);
      const tx = db!.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(safeBlob, id);
      tx.oncomplete = () => {
        window.clearTimeout(timer);
        resolve();
      };
      tx.onerror = () => {
        window.clearTimeout(timer);
        reject(tx.error ?? new Error('Erreur écriture blob'));
      };
      tx.onabort = () => {
        window.clearTimeout(timer);
        reject(tx.error ?? new Error('Écriture annulée'));
      };
    });
    return true;
  } catch {
    return false;
  } finally {
    try {
      db?.close();
    } catch {
      // Ignore
    }
  }
}

export async function saveMediaBlobsBatch(
  entries: { id: string; blob: Blob; filename?: string }[]
): Promise<boolean> {
  if (entries.length === 0) return true;
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const timeoutMs = Math.min(20000, Math.max(5000, entries.length * 400));
      const timer = window.setTimeout(() => reject(new Error('Batch save timeout')), timeoutMs);
      const tx = db!.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      for (const entry of entries) {
        const resolvedType = entry.filename
          ? inferMimeType(entry.filename, entry.blob.type)
          : entry.blob.type || 'application/octet-stream';
        const safeBlob =
          entry.blob.type === resolvedType
            ? entry.blob
            : new Blob([entry.blob], { type: resolvedType });
        store.put(safeBlob, entry.id);
      }
      tx.oncomplete = () => {
        window.clearTimeout(timer);
        resolve();
      };
      tx.onerror = () => {
        window.clearTimeout(timer);
        reject(tx.error ?? new Error('Erreur écriture batch'));
      };
      tx.onabort = () => {
        window.clearTimeout(timer);
        reject(tx.error ?? new Error('Écriture batch annulée'));
      };
    });
    return true;
  } catch {
    return false;
  } finally {
    try {
      db?.close();
    } catch {
      // Ignore
    }
  }
}

export async function loadMediaBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openMediaDB();
    const result = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error ?? new Error('Erreur lecture blob'));
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Erreur suppression blob'));
      tx.onabort = () => reject(tx.error ?? new Error('Suppression annulée'));
    });
  } catch {
    // Ignore
  } finally {
    try {
      db?.close();
    } catch {
      // Ignore
    }
  }
}

export async function deleteMediaBlobs(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      for (const id of ids) store.delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Erreur suppression blobs'));
      tx.onabort = () => reject(tx.error ?? new Error('Suppression annulée'));
    });
  } catch {
    // Ignore
  } finally {
    try {
      db?.close();
    } catch {
      // Ignore
    }
  }
}

export async function clearMediaBlobs(): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Erreur suppression blobs'));
    });
    db.close();
  } catch {
    // Ignore
  }
}

export async function hydrateImportedMedia(
  metaList: Omit<MediaItem, 'src'>[]
): Promise<MediaItem[]> {
  if (metaList.length === 0) return [];
  let db: IDBDatabase | null = null;
  try {
    db = await openMediaDB();
    const blobMap = await new Promise<Map<string, Blob>>((resolve) => {
      const results = new Map<string, Blob>();
      const tx = db!.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      for (const meta of metaList) {
        const req = store.get(meta.id);
        req.onsuccess = () => {
          if (req.result) results.set(meta.id, req.result as Blob);
        };
      }
      tx.oncomplete = () => resolve(results);
      tx.onerror = () => resolve(results);
      tx.onabort = () => resolve(results);
    });

    const hydrated: MediaItem[] = [];
    for (const meta of metaList) {
      const blob = blobMap.get(meta.id);
      if (blob) {
        const mimeType = inferMimeType(meta.filename, blob.type);
        const typedBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
        hydrated.push({
          ...meta,
          src: URL.createObjectURL(typedBlob),
          isUserImported: true,
        });
      }
    }
    return hydrated;
  } catch {
    return [];
  } finally {
    try {
      db?.close();
    } catch {
      // Ignore
    }
  }
}

export function probeVideoDuration(url: string): Promise<number | undefined> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    const done = (val?: number) => {
      video.removeAttribute('src');
      video.load();
      resolve(val);
    };
    const timer = window.setTimeout(() => done(undefined), 2500);
    video.onloadedmetadata = () => {
      window.clearTimeout(timer);
      done(Number.isFinite(video.duration) ? video.duration : undefined);
    };
    video.onerror = () => {
      window.clearTimeout(timer);
      done(undefined);
    };
    video.src = url;
  });
}

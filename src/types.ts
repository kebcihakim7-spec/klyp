export type MediaType = 'photo' | 'video';

export type Decision = 'keep' | 'trash';

export type ScreenId = 'home' | 'swipe' | 'trash' | 'summary';

export type AccessMode = 'full' | 'limited';

export type SortOrder = 'chronological' | 'random';

export type SortScope = 'all' | 'album';

export type SmartFilterId =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'last7days'
  | 'shuffle'
  | 'favorites'
  | 'screenshots'
  | 'videos'
  | 'photos'
  | 'recordings'
  | 'album';

export type ThemeMode = 'light' | 'dark' | 'system';

export const BATCH_LIMIT_OPTIONS = [25, 50, 150] as const;
export type BatchLimit = (typeof BATCH_LIMIT_OPTIONS)[number];

export const FAVORITES_ALBUM_NAME = 'Favoris';

export interface MediaItem {
  id: string;
  filename: string;
  type: MediaType;
  src: string;
  capturedAt: string;
  sizeBytes: number;
  durationSec?: number;
  dimensions?: string;
  location?: string;
  album?: string;
  isFavorite?: boolean;
  visualStyle?: {
    transform?: string;
    filter?: string;
  };
  isUserImported?: boolean;
  inLimitedAccess?: boolean;
  isSimulatedVideo?: boolean;
  note?: string;
}

export interface HistoryEntry {
  mediaId: string;
  decision: Decision;
  decidedAt: string;
}

export interface PersistedState {
  version: number;
  /** Kept photos stay marked 'keep' so they never appear again in the swipe queue */
  decisions: Record<string, Decision>;
  /** Confirmed deletions moved to 'Supprimées récemment' (removed from main gallery) */
  recentlyDeleted: Record<string, string>;
  history: HistoryEntry[];
  lastMediaId: string | null;
  accessMode: AccessMode;
  sortOrder: SortOrder;
  sortScope: SortScope;
  smartFilter?: SmartFilterId;
  selectedAlbum: string | null;
  themeMode: ThemeMode;
  /** Number of items in Trash before displaying a reminder to review and empty */
  batchLimit: number;
  /** Tracks last trash threshold count that the user dismissed during a session */
  dismissedLimitAt: number;
  importedMeta: Omit<MediaItem, 'src'>[];
  updatedAt: string;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 Mo';
  const mb = bytes / (1024 * 1024);
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2).replace('.', ',')} Go`;
  }
  if (mb >= 10) {
    return `${Math.round(mb)} Mo`;
  }
  return `${mb.toFixed(1).replace('.', ',')} Mo`;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds)) return '0:00';
  const total = Math.max(0, Math.round(seconds));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatDateFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatDateShortFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
  }).format(date);
}

export function formatMonthYearFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const formatted = new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatTimeFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

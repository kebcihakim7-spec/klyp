export type MediaType = 'photo' | 'video';

export type Decision = 'keep' | 'trash';

export type ScreenId = 'home' | 'swipe' | 'trash' | 'summary' | 'settings';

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
  width?: number;
  height?: number;
  album?: string;
  albumIds?: string[];
  isFavorite?: boolean;
  isScreenshot?: boolean;
  isRecording?: boolean;
}

export interface HistoryEntry {
  mediaId: string;
  decision: Decision;
  decidedAt: string;
}

export interface AlbumSummary {
  id: string;
  name: string;
  count: number;
  remainingCount?: number;
  coverItem: MediaItem;
  isFavorites?: boolean;
}

export interface PersistedState {
  version: number;
  decisions: Record<string, Decision>;
  recentlyDeleted: Record<string, string>;
  history: HistoryEntry[];
  lastMediaId: string | null;
  sortOrder: SortOrder;
  sortScope: SortScope;
  smartFilter?: SmartFilterId;
  selectedAlbum: string | null;
  themeMode: ThemeMode;
  batchLimit: number;
  dismissedLimitAt: number;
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

const DATE_FR = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const DATE_SHORT_FR = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'short',
});

const MONTH_YEAR_FR = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
});

const TIME_FR = new Intl.DateTimeFormat('fr-FR', {
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return DATE_FR.format(date);
}

export function formatDateShortFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return DATE_SHORT_FR.format(date);
}

export function formatMonthYearFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const formatted = MONTH_YEAR_FR.format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatTimeFr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return TIME_FR.format(date);
}

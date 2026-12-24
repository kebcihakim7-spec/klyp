import { FAVORITES_ALBUM_NAME, MediaItem, SmartFilterId } from '../types';

export function startOfDayMs(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function isTodayIso(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return startOfDayMs(d) === startOfDayMs(now);
}

export function isYesterdayIso(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const yesterdayStart = startOfDayMs(now) - 24 * 60 * 60 * 1000;
  return startOfDayMs(d) === yesterdayStart;
}

export function isLast7DaysIso(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  const sevenDaysAgoStart = startOfDayMs(now) - 6 * 24 * 60 * 60 * 1000;
  const itemDay = startOfDayMs(d);
  return itemDay >= sevenDaysAgoStart && itemDay <= startOfDayMs(now);
}

const SCREENSHOT_RE = /(screenshot|capture|screen[\s_-]?shot|captura)/i;
const RECORDING_RE = /(screen[\s_-]?record|replay|enreg|rprecording|rp-?replay|record)/i;

export function isScreenshotItem(item: MediaItem): boolean {
  if (item.isScreenshot) return true;
  if (item.album && /capture|screenshot/i.test(item.album)) return true;
  return SCREENSHOT_RE.test(item.filename);
}

export function isRecordingItem(item: MediaItem): boolean {
  if (item.type !== 'video') return false;
  if (item.isRecording) return true;
  if (item.album && /enreg|record/i.test(item.album)) return true;
  return RECORDING_RE.test(item.filename);
}

export function matchesSmartFilter(
  item: MediaItem,
  filter: SmartFilterId,
  selectedAlbum: string | null,
  now = new Date()
): boolean {
  switch (filter) {
    case 'all':
    case 'shuffle':
      return true;
    case 'today':
      return isTodayIso(item.capturedAt, now);
    case 'yesterday':
      return isYesterdayIso(item.capturedAt, now);
    case 'last7days':
      return isLast7DaysIso(item.capturedAt, now);
    case 'favorites':
      return Boolean(item.isFavorite) || item.album === FAVORITES_ALBUM_NAME;
    case 'screenshots':
      return isScreenshotItem(item);
    case 'videos':
      return item.type === 'video';
    case 'photos':
      return item.type === 'photo';
    case 'recordings':
      return isRecordingItem(item);
    case 'album':
      if (!selectedAlbum) return true;
      if (selectedAlbum === FAVORITES_ALBUM_NAME) {
        return Boolean(item.isFavorite) || item.album === FAVORITES_ALBUM_NAME;
      }
      return (
        (item.albumIds ?? []).includes(selectedAlbum) ||
        (item.album || 'Autres') === selectedAlbum
      );
    default:
      return true;
  }
}

export function getSmartFilterLabel(
  filter: SmartFilterId,
  selectedAlbum: string | null
): string {
  switch (filter) {
    case 'today':
      return "Aujourd'hui";
    case 'yesterday':
      return 'Hier';
    case 'last7days':
      return '7 derniers jours';
    case 'shuffle':
      return 'Mélanger';
    case 'favorites':
      return 'Favoris';
    case 'screenshots':
      return 'Captures';
    case 'videos':
      return 'Vidéos';
    case 'photos':
      return 'Photos';
    case 'recordings':
      return 'Enregistrements';
    case 'album':
      return selectedAlbum || 'Album';
    case 'all':
    default:
      return 'Toutes les photos';
  }
}

export interface SmartTileData {
  id: SmartFilterId;
  albumName?: string;
  label: string;
  count: number;
  coverItem: MediaItem | null;
  dateBadge?: { month: string; day: string };
}

const MONTH_SHORT_FR = new Intl.DateTimeFormat('fr-FR', { month: 'short' });

function getDateBadge(date: Date): { month: string; day: string } {
  const month = MONTH_SHORT_FR.format(date)
    .toUpperCase()
    .replace(/\./g, '')
    .slice(0, 4);
  return {
    month: `${month}.`,
    day: String(date.getDate()),
  };
}

export function buildRecentAndUtilityTiles(items: MediaItem[]): {
  recent: SmartTileData[];
  utilities: SmartTileData[];
} {
  const now = new Date();
  const yesterday = new Date(startOfDayMs(now) - 24 * 60 * 60 * 1000);

  const todayItems = items.filter((it) => isTodayIso(it.capturedAt, now));
  const yesterdayItems = items.filter((it) => isYesterdayIso(it.capturedAt, now));
  const last7Items = items.filter((it) => isLast7DaysIso(it.capturedAt, now));

  const favItems = items.filter(
    (it) => Boolean(it.isFavorite) || it.album === FAVORITES_ALBUM_NAME
  );
  const screenshotItems = items.filter(isScreenshotItem);
  const videoItems = items.filter((it) => it.type === 'video');
  const photoItems = items.filter((it) => it.type === 'photo');
  const recordingItems = items.filter(isRecordingItem);

  const recent: SmartTileData[] = [
    {
      id: 'today',
      label: "Aujourd'hui",
      count: todayItems.length,
      coverItem: todayItems[0] ?? null,
      dateBadge: getDateBadge(now),
    },
    {
      id: 'yesterday',
      label: 'Hier',
      count: yesterdayItems.length,
      coverItem: yesterdayItems[0] ?? null,
      dateBadge: getDateBadge(yesterday),
    },
    {
      id: 'last7days',
      label: '7 derniers jours',
      count: last7Items.length,
      coverItem: last7Items[0] ?? null,
    },
  ];

  const utilities: SmartTileData[] = [
    {
      id: 'shuffle',
      label: 'Mélanger',
      count: items.length,
      coverItem: items[0] ?? null,
    },
    {
      id: 'favorites',
      label: 'Favoris',
      count: favItems.length,
      coverItem: favItems[0] ?? null,
    },
    {
      id: 'screenshots',
      label: "Captures d'écran",
      count: screenshotItems.length,
      coverItem: screenshotItems[0] ?? null,
    },
    {
      id: 'videos',
      label: 'Vidéos',
      count: videoItems.length,
      coverItem: videoItems[0] ?? null,
    },
    {
      id: 'photos',
      label: 'Photos',
      count: photoItems.length,
      coverItem: photoItems[0] ?? null,
    },
    {
      id: 'recordings',
      label: 'Enregistrements',
      count: recordingItems.length,
      coverItem: recordingItems[0] ?? null,
    },
  ];

  return { recent, utilities };
}

import { Platform } from 'react-native';
import {
  Album,
  AlbumType,
  Asset,
  AssetField,
  MediaSubtype,
  MediaType as LibraryMediaType,
  Query,
  getPermissionsAsync,
  presentPermissionsPicker,
  requestPermissionsAsync,
  type PermissionResponse,
} from 'expo-media-library';
import { AlbumSummary, FAVORITES_ALBUM_NAME, MediaItem } from '../types';

const PAGE_SIZE = 400;

function isFavoritesTitle(title: string): boolean {
  return /favori/i.test(title);
}

function toIso(creationTime: number | null): string {
  if (!creationTime) return new Date().toISOString();
  const ms = creationTime < 1e12 ? creationTime * 1000 : creationTime;
  return new Date(ms).toISOString();
}

function metadataToItem(meta: {
  id: string;
  filename: string | null;
  mediaType: LibraryMediaType;
  width: number | null;
  height: number | null;
  duration: number | null;
  creationTime: number | null;
  isFavorite: boolean;
  mediaSubtypes?: MediaSubtype[];
}): MediaItem | null {
  if (meta.mediaType !== LibraryMediaType.IMAGE && meta.mediaType !== LibraryMediaType.VIDEO) {
    return null;
  }
  const subtypes = meta.mediaSubtypes ?? [];
  return {
    id: meta.id,
    filename: meta.filename || (meta.mediaType === LibraryMediaType.VIDEO ? 'Vidéo' : 'Photo'),
    type: meta.mediaType === LibraryMediaType.VIDEO ? 'video' : 'photo',
    src: meta.id,
    capturedAt: toIso(meta.creationTime),
    sizeBytes: 0,
    durationSec: meta.duration ?? undefined,
    width: meta.width ?? undefined,
    height: meta.height ?? undefined,
    isFavorite: meta.isFavorite,
    isScreenshot: subtypes.includes(MediaSubtype.SCREENSHOT),
    isRecording: subtypes.includes(MediaSubtype.SCREEN_RECORDING),
  };
}

async function queryAllMetadata(): Promise<MediaItem[]> {
  const items: MediaItem[] = [];
  let offset = 0;
  while (true) {
    const page = await new Query()
      .within(AssetField.MEDIA_TYPE, [LibraryMediaType.IMAGE, LibraryMediaType.VIDEO])
      .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
      .offset(offset)
      .limit(PAGE_SIZE)
      .exeForMetadata();
    for (const meta of page) {
      const item = metadataToItem(meta);
      if (item) items.push(item);
    }
    if (page.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }
  return items;
}

async function loadAlbumMembership(
  items: MediaItem[]
): Promise<{ items: MediaItem[]; albums: AlbumSummary[] }> {
  const byId = new Map(items.map((item) => [item.id, item]));
  const albums: AlbumSummary[] = [];

  let albumMetas: { id: string; title: string; type: AlbumType | null }[] = [];
  try {
    albumMetas = await Album.getAlbumsMetadata();
  } catch {
    albumMetas = [];
  }

  if (Platform.OS === 'ios') {
    try {
      const smart = await Album.getSmartAlbums();
      for (const album of smart) {
        const title = await album.getTitle();
        if (!albumMetas.some((meta) => meta.id === album.id)) {
          albumMetas.push({ id: album.id, title, type: AlbumType.SMART_ALBUM });
        }
      }
    } catch {
      // Smart albums are iOS-only
    }
  }

  for (const meta of albumMetas) {
    try {
      const albumItems = await new Query()
        .album(new Album(meta.id))
        .orderBy({ key: AssetField.CREATION_TIME, ascending: false })
        .exeForMetadata();
      const mapped: MediaItem[] = [];
      for (const asset of albumItems) {
        const existing = byId.get(asset.id);
        if (!existing) continue;
        existing.albumIds = [...(existing.albumIds ?? []), meta.id, meta.title];
        if (!existing.album) existing.album = isFavoritesTitle(meta.title) ? FAVORITES_ALBUM_NAME : meta.title;
        mapped.push(existing);
      }
      if (mapped.length === 0) continue;
      const isFavorites = isFavoritesTitle(meta.title);
      albums.push({
        id: meta.id,
        name: isFavorites ? FAVORITES_ALBUM_NAME : meta.title,
        count: mapped.length,
        coverItem: mapped[0],
        isFavorites,
      });
    } catch {
      // Skip albums that cannot be read
    }
  }

  const favoriteItems = items.filter((item) => item.isFavorite);
  if (favoriteItems.length > 0 && !albums.some((album) => album.isFavorites)) {
    albums.unshift({
      id: 'favorites',
      name: FAVORITES_ALBUM_NAME,
      count: favoriteItems.length,
      coverItem: favoriteItems[0],
      isFavorites: true,
    });
  }

  albums.sort((a, b) => {
    if (a.isFavorites) return -1;
    if (b.isFavorites) return 1;
    return b.count - a.count;
  });

  return { items, albums };
}

export async function checkLibraryPermission(): Promise<PermissionResponse> {
  return getPermissionsAsync(false, ['photo', 'video']);
}

export async function requestLibraryPermission(): Promise<PermissionResponse> {
  return requestPermissionsAsync(false, ['photo', 'video']);
}

export async function openLimitedPicker(): Promise<void> {
  await presentPermissionsPicker(['photo', 'video']);
}

export async function loadPhotoLibrary(): Promise<{
  items: MediaItem[];
  albums: AlbumSummary[];
}> {
  const items = await queryAllMetadata();
  return loadAlbumMembership(items);
}

export async function deleteLibraryAssets(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await Asset.delete(ids.map((id) => new Asset(id)));
}

export async function resolveAssetUri(id: string): Promise<string> {
  try {
    return await new Asset(id).getUri();
  } catch {
    return id;
  }
}

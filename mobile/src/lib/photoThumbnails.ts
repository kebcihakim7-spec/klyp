import { Platform } from 'react-native';
import KlypPhotoThumbnails from '../../modules/klyp-photo-thumbnails';

export function nativeThumbnailModuleAvailable(): boolean {
  return Platform.OS === 'ios' && KlypPhotoThumbnails != null;
}

export async function getPhotoThumbnail(
  assetId: string,
  width: number,
  height: number
): Promise<string | null> {
  if (!nativeThumbnailModuleAvailable()) return null;

  return KlypPhotoThumbnails!.getThumbnail(assetId, width, height);
}

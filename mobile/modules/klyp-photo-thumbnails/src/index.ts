import { requireOptionalNativeModule } from 'expo-modules-core';

export interface KlypPhotoThumbnailsModule {
  getThumbnail(assetId: string, width: number, height: number): Promise<string | null>;
}

export default requireOptionalNativeModule<KlypPhotoThumbnailsModule>('KlypPhotoThumbnails');

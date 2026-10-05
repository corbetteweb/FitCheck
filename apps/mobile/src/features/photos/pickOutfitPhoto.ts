import * as ImagePicker from 'expo-image-picker';

import { brand } from '@/config/brand';
import { AppError } from '@/features/errors/appError';

import { keepPhoto } from './photoStore';

export type PhotoSource = 'camera' | 'library';

/**
 * Take or choose one outfit photo and keep a copy in Wearence's own storage, so the draft,
 * screening and the published outfit never lose it. Undefined when the member cancels;
 * throws a permission AppError when access was refused.
 */
export async function pickOutfitPhoto(source: PhotoSource): Promise<string | undefined> {
  const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new AppError('permission', source === 'camera'
      ? `Camera access is needed to take an outfit photo in ${brand.name}. You can allow it in Settings or choose a photo from your library.`
      : `Photo access is needed to choose an outfit photo in ${brand.name}. You can allow it in Settings or take a new photo.`);
  }
  const result = source === 'camera'
    ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
    : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
  const asset = !result.canceled ? result.assets[0] : undefined;
  return asset ? keepPhoto(asset.uri, asset.mimeType ?? undefined) : undefined;
}

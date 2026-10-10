import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { apiUrl } from '@/features/api/client';
import { AppError, appErrorFromResponse } from '@/features/errors/appError';
import { deletePhoto, keepPhoto, uploadPhoto } from '@/features/photos/photoStore';

/** Scans a temporary label photo; never attaches it to the public outfit. */
export async function scanLabel(source: 'camera' | 'library'): Promise<string | undefined> {
  const url = apiUrl('/content/scan-label');
  if (!url) throw new AppError('server', 'Label scanning is not available yet. Enter the label details manually.');
  // Browser pickers must open directly from the button gesture.
  if (Platform.OS !== 'web') {
    const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) throw new AppError('permission', 'Allow camera or photo access in Settings, or enter label details manually.');
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  const asset = !result.canceled ? result.assets[0] : undefined;
  if (!asset) return undefined;
  if (asset.fileSize && asset.fileSize > 8 * 1024 * 1024) throw new AppError('validation', 'Choose a label photo smaller than 8 MB.');
  const uri = await keepPhoto(asset.uri, asset.mimeType ?? undefined);
  try {
    const response = await uploadPhoto(url, uri, {});
    const body = JSON.parse(response.body) as { text?: unknown };
    if (response.status < 200 || response.status >= 300) throw appErrorFromResponse(response.status, body);
    if (typeof body.text !== 'string' || !body.text.trim()) throw new AppError('validation', 'No label text was found. Try a closer photo or enter the details manually.');
    return body.text.slice(0, 6000);
  } finally {
    await deletePhoto(uri).catch(() => undefined);
    if (Platform.OS === 'web' && asset.uri.startsWith('blob:')) URL.revokeObjectURL(asset.uri);
  }
}

import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { ScreenShell } from '@/components/ScreenShell';
import { brand } from '@/config/brand';
import { AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { keepPhoto } from '@/features/photos/photoStore';

export default function CaptureScreen() {
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState<{ error: AppError; source: 'camera' | 'library' } | null>(null);
  const { draft, isHydrated } = useFitCheck();
  const hasDraft = isHydrated && Boolean(draft.imageUri);

  async function choosePhoto(source: 'camera' | 'library') {
    setIsPicking(true);
    setError(null);

    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setError({
          source,
          error: new AppError('permission', source === 'camera'
            ? `Camera access is needed to take an outfit photo in ${brand.name}. You can allow it in Settings or choose a photo from your library.`
            : `Photo access is needed to choose an outfit photo in ${brand.name}. You can allow it in Settings or take a new photo.`),
        });
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });

      const asset = !result.canceled ? result.assets[0] : undefined;
      if (asset) {
        // Copy the photo out of the camera/picker cache into Wearence's own storage first,
        // so the draft, screening and the published outfit never lose it.
        const imageUri = await keepPhoto(asset.uri, asset.mimeType ?? undefined);
        router.push({ pathname: '/review', params: { imageUri } });
      }
    } catch (caught) {
      setError({ source, error: toAppError(caught) });
    } finally {
      setIsPicking(false);
    }
  }

  return (
    <ScreenShell
      eyebrow="New outfit"
      title="Capture your look."
      description="Take a new outfit photo or choose one you already love."
    >
      <View className="gap-3">
        <View className="aspect-[3/4] items-center justify-center rounded-card border border-dashed border-border bg-muted px-6">
          <Text className="text-center text-lg font-semibold text-foreground">Ready to capture your outfit?</Text>
          <Text className="mt-2 text-center text-sm leading-5 text-subtle">
            Use a clear, well-lit photo that shows the outfit you want to share.
          </Text>
        </View>

        {hasDraft ? (
          <View className="gap-3 rounded-card border border-border bg-surface p-4">
            <View className="gap-1">
              <Text className="font-semibold text-foreground">You have an unfinished outfit</Text>
              <Text className="text-sm leading-5 text-subtle">Your photo and garment details were saved on this device. Pick up where you left off, or start a new one below.</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Resume unfinished outfit"
              className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-3"
              onPress={() => router.push('/categorize')}
            >
              <Text className="font-semibold text-primary-foreground">Resume outfit</Text>
            </Pressable>
          </View>
        ) : null}

        {error ? (
          <ErrorNotice
            {...describeAppError(error.error, { action: error.source === 'camera' ? 'open your camera' : 'open your photos' })}
            onRetry={() => void choosePhoto(error.source)}
            isRetrying={isPicking}
          />
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={isPicking ? 'Opening camera or photos' : 'Take an outfit photo'}
          accessibilityState={{ disabled: isPicking, busy: isPicking }}
          className="items-center rounded-full bg-primary px-5 py-4"
          disabled={isPicking}
          onPress={() => void choosePhoto('camera')}
        >
          {isPicking ? <ActivityIndicator accessibilityElementsHidden importantForAccessibility="no-hide-descendants" /> : <Text className="font-semibold text-primary-foreground">Take photo</Text>}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose an outfit photo from library"
          accessibilityState={{ disabled: isPicking }}
          className="items-center rounded-full border border-border bg-surface px-5 py-4"
          disabled={isPicking}
          onPress={() => void choosePhoto('library')}
        >
          <Text className="font-semibold text-foreground">Choose from library</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel outfit capture"
          className="items-center px-5 py-3"
          onPress={() => router.back()}
        >
          <Text className="font-medium text-subtle">Cancel</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { brand } from '@/config/brand';

export default function CaptureScreen() {
  const [isPicking, setIsPicking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function choosePhoto(source: 'camera' | 'library') {
    setIsPicking(true);
    setMessage(null);

    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setMessage(
          source === 'camera'
            ? `Camera access is needed to take an outfit photo in ${brand.name}. You can also choose a photo from your library.`
            : `Photo access is needed to choose an outfit photo in ${brand.name}.`,
        );
        return;
      }

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
          : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });

      if (!result.canceled && result.assets[0]) {
        router.push({ pathname: '/review', params: { imageUri: result.assets[0].uri } });
      }
    } catch {
      setMessage('We could not open your camera or photos. Please try again.');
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

        {message ? (
          <Text accessibilityRole="alert" className="rounded-card bg-muted p-4 text-sm text-foreground">
            {message}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Take an outfit photo"
          className="items-center rounded-full bg-primary px-5 py-4"
          disabled={isPicking}
          onPress={() => void choosePhoto('camera')}
        >
          {isPicking ? <ActivityIndicator /> : <Text className="font-semibold text-primary-foreground">Take photo</Text>}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose an outfit photo from library"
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

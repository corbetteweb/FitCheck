import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { portraitFrame, PORTRAIT_BROWN, PORTRAIT_PAPER, type PortraitFrame } from '@/features/photos/portrait';
import { resolvePhoto } from '@/features/photos/photoStore';

/** Same rendering in the editor and profile: original subject, brown canvas, cream fade. */
export function ProfilePortrait({ uri, frame, onError }: { uri: string; frame?: PortraitFrame; onError?: () => void }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { zoom, x, y } = portraitFrame(frame);
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: PORTRAIT_BROWN, overflow: 'hidden' }]} onLayout={(event) => setSize(event.nativeEvent.layout)}>
    <Image source={{ uri: resolvePhoto(uri) }} resizeMode="contain" accessibilityRole="image" accessibilityLabel="Your portrait, with original clothing, on a brown background" onError={onError} style={{ position: 'absolute', width: size.width * zoom, height: size.height * zoom, left: size.width * (1 - zoom) / 2 + x * size.width * zoom / 2, top: size.height * (1 - zoom) / 2 + y * size.height * zoom / 2 }} />
    <LinearGradient colors={['rgba(251,246,235,0)', 'rgba(251,246,235,0.14)', 'rgba(251,246,235,0.58)', PORTRAIT_PAPER]} locations={[0, 0.28, 0.68, 1]} dither style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '18%' }} />
  </View>;
}

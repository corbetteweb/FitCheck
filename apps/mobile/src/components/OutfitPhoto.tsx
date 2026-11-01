import { useEffect, useState } from 'react';
import { Image, type ImageProps, Text, View } from 'react-native';

import { resolvePhoto } from '@/features/photos/photoStore';

/**
 * An outfit photo kept on this device. If the file can no longer be read (for example a
 * photo saved by an older version from the camera's temporary cache, since cleared), it
 * says so instead of showing an empty box.
 */
export function OutfitPhoto({ uri, className, compactFallback = false, ...props }: Omit<ImageProps, 'source'> & { uri?: string; className?: string; compactFallback?: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);

  if (!uri || failed) {
    return (
      <View className={`items-center justify-center bg-muted ${compactFallback ? 'p-3' : 'p-6'} ${className ?? ''}`} style={props.style} accessibilityRole="image" accessibilityLabel="Photo not available">
        <Text className="text-center text-sm font-semibold text-foreground">Photo not available</Text>
        {!compactFallback ? <Text className="mt-1 text-center text-xs leading-5 text-subtle">This photo is no longer on this device.</Text> : null}
      </View>
    );
  }
  return <Image {...props} source={{ uri: resolvePhoto(uri) }} className={className} onError={() => setFailed(true)} />;
}

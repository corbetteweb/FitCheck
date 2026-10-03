import { router, useLocalSearchParams } from 'expo-router';
import { Image, Pressable, Text, View } from 'react-native';

import { ErrorNotice } from '@/components/ErrorNotice';
import { ScreenShell } from '@/components/ScreenShell';
import { describeAppError } from '@/features/errors/appError';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';

export default function FitDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { isHydrated, getPublishedFitCheck, storageError, retryStorage } = useFitCheck();
  const fit = id ? getPublishedFitCheck(id) : undefined;

  if (!isHydrated) {
    return (
      <ScreenShell eyebrow="Portfolio" title="Loading outfit" description="Restoring this outfit from your saved portfolio.">
        {storageError?.operation === 'load' ? (
          <ErrorNotice {...describeAppError(storageError.error, { action: 'load your saved outfits', reassurance: 'They are still on this device.' })} onRetry={() => void retryStorage()} />
        ) : null}
      </ScreenShell>
    );
  }

  if (!fit) {
    return (
      <ScreenShell eyebrow="Portfolio" title="Outfit not found" description="This outfit is not available in the current portfolio.">
        <Pressable accessibilityRole="button" className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/portfolio')}>
          <Text className="font-semibold text-primary-foreground">Back to Portfolio</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell eyebrow="Outfit" title="Outfit details" description={`Published ${new Date(fit.publishedAt).toLocaleDateString()}`}>
      <View className="gap-4">
        <Image source={{ uri: fit.imageUri }} resizeMode="cover" className="aspect-[3/4] w-full rounded-card bg-muted" accessibilityRole="image" accessibilityLabel="Published outfit" />
        {fit.garments.map((garment, index) => (
          <View key={garment.id} className="gap-2 rounded-card border border-border bg-surface p-5">
            <Text className="text-lg font-semibold text-foreground">{garment.productName || `${garment.category} ${index + 1}`}</Text>
            <Text className="text-sm text-subtle">Category: {garment.category}</Text>
            {garment.customBrandName ? <Text className="text-sm text-subtle">Brand or maker: {garment.customBrandName}</Text> : null}
            {garment.customRetailerName ? <Text className="text-sm text-subtle">Retailer: {garment.customRetailerName}</Text> : null}
            {garment.customStoreLocationName ? <Text className="text-sm text-subtle">Store location: {garment.customStoreLocationName}</Text> : null}
            {garment.color ? <Text className="text-sm text-subtle">Color: {garment.color}</Text> : null}
            {garment.material ? <Text className="text-sm text-subtle">Material: {garment.material}</Text> : null}
            {garment.styleTags ? <Text className="text-sm text-subtle">Style: {garment.styleTags}</Text> : null}
            {garment.price ? <Text className="text-sm text-subtle">Price: {garment.price}</Text> : null}
            {garment.sourceType ? <Text className="text-sm capitalize text-subtle">Ownership/source: {garment.sourceType}</Text> : null}
          </View>
        ))}
        <Pressable accessibilityRole="button" className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => router.replace('/portfolio')}>
          <Text className="font-semibold text-foreground">View Portfolio</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

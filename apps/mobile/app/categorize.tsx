import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';

const categories = ['Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory'];

export default function CategorizeScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri?: string }>();
  const { draft, setDraftImage, setDraftGarments } = useFitCheck();
  const resolvedImageUri = draft.imageUri || imageUri;
  const [category, setCategory] = useState(draft.garments[0]?.category || 'Top');
  const [brand, setBrand] = useState(draft.garments[0]?.customBrandName || '');
  const [itemName, setItemName] = useState(draft.garments[0]?.productName || '');

  if (!resolvedImageUri) {
    return (
      <ScreenShell eyebrow="New FitCheck" title="Photo required" description="Add a photo before categorizing your outfit.">
        <Pressable className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/capture')}>
          <Text className="font-semibold text-primary-foreground">Add a photo</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const continueToPreview = () => {
    if (!draft.imageUri) setDraftImage(resolvedImageUri);
    setDraftGarments([
      {
        id: draft.garments[0]?.id || `garment-${Date.now()}`,
        category,
        customBrandName: brand.trim() || undefined,
        productName: itemName.trim() || undefined,
      },
    ]);
    router.push('/post-preview');
  };

  return (
    <ScreenShell eyebrow="Step 3 of 4" title="What are you wearing?" description="Start with one key garment. The draft model now supports structured garment references as the catalog grows.">
      <View className="gap-5">
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Category</Text>
          <View className="flex-row flex-wrap gap-2">
            {categories.map((option) => (
              <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: category === option }} className={`rounded-full border px-4 py-3 ${category === option ? 'border-primary bg-primary' : 'border-border bg-surface'}`} onPress={() => setCategory(option)}>
                <Text className={category === option ? 'font-semibold text-primary-foreground' : 'font-semibold text-foreground'}>{option}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Brand or maker</Text>
          <TextInput accessibilityLabel="Brand or maker" className="rounded-2xl border border-border bg-surface px-4 py-4 text-foreground" placeholder="Optional" placeholderTextColor="#71717a" value={brand} onChangeText={setBrand} />
        </View>
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Item name</Text>
          <TextInput accessibilityLabel="Garment item name" className="rounded-2xl border border-border bg-surface px-4 py-4 text-foreground" placeholder="e.g. Linen overshirt" placeholderTextColor="#71717a" value={itemName} onChangeText={setItemName} />
        </View>
        <Pressable accessibilityRole="button" className="items-center rounded-full bg-primary px-5 py-4" onPress={continueToPreview}>
          <Text className="font-semibold text-primary-foreground">Preview FitCheck</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

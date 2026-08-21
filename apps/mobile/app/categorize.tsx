import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { type GarmentDraft, useFitCheck } from '@/features/fitcheck/FitCheckContext';

const categories = ['Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory'];
const sourceTypes: GarmentDraft['sourceType'][] = ['owned', 'new', 'thrifted', 'borrowed'];

function emptyGarment(): GarmentDraft {
  return {
    id: `garment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category: 'Top',
  };
}

export default function CategorizeScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri?: string }>();
  const { draft, setDraftImage, setDraftGarments } = useFitCheck();
  const resolvedImageUri = draft.imageUri || imageUri;
  const [garments, setGarments] = useState<GarmentDraft[]>(draft.garments.length ? draft.garments : [emptyGarment()]);

  if (!resolvedImageUri) {
    return (
      <ScreenShell eyebrow="New FitCheck" title="Photo required" description="Add a photo before categorizing your outfit.">
        <Pressable className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/capture')}>
          <Text className="font-semibold text-primary-foreground">Add a photo</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const updateGarment = (id: string, patch: Partial<GarmentDraft>) => {
    setGarments((current) => current.map((garment) => (garment.id === id ? { ...garment, ...patch } : garment)));
  };

  const removeGarment = (id: string) => {
    setGarments((current) => (current.length === 1 ? current : current.filter((garment) => garment.id !== id)));
  };

  const continueToPreview = () => {
    if (!draft.imageUri) setDraftImage(resolvedImageUri);
    setDraftGarments(garments);
    router.push('/post-preview');
  };

  return (
    <ScreenShell eyebrow="Step 3 of 4" title="What are you wearing?" description="Tag each garment. Catalog-backed fields can replace these freeform values as canonical records are introduced.">
      <ScrollView className="flex-1" contentContainerClassName="gap-5 pb-8" keyboardShouldPersistTaps="handled">
        {garments.map((garment, index) => (
          <View key={garment.id} className="gap-4 rounded-card border border-border bg-surface p-5">
            <View className="flex-row items-center justify-between gap-3">
              <Text className="text-lg font-semibold text-foreground">Garment {index + 1}</Text>
              {garments.length > 1 ? (
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove garment ${index + 1}`} onPress={() => removeGarment(garment.id)}>
                  <Text className="font-semibold text-danger">Remove</Text>
                </Pressable>
              ) : null}
            </View>

            <View className="gap-2">
              <Text className="font-semibold text-foreground">Category</Text>
              <View className="flex-row flex-wrap gap-2">
                {categories.map((option) => (
                  <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: garment.category === option }} className={`rounded-full border px-4 py-3 ${garment.category === option ? 'border-primary bg-primary' : 'border-border bg-surface'}`} onPress={() => updateGarment(garment.id, { category: option })}>
                    <Text className={garment.category === option ? 'font-semibold text-primary-foreground' : 'font-semibold text-foreground'}>{option}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Field label="Brand or maker" value={garment.customBrandName || ''} placeholder="Optional" onChangeText={(value) => updateGarment(garment.id, { customBrandName: value || undefined })} />
            <Field label="Store or source" value={garment.customRetailerName || ''} placeholder="e.g. Nordstrom, local boutique" onChangeText={(value) => updateGarment(garment.id, { customRetailerName: value || undefined })} />
            <Field label="Product or item name" value={garment.productName || ''} placeholder="e.g. Linen overshirt" onChangeText={(value) => updateGarment(garment.id, { productName: value || undefined })} />
            <Field label="Color" value={garment.color || ''} placeholder="Optional" onChangeText={(value) => updateGarment(garment.id, { color: value || undefined })} />
            <Field label="Material" value={garment.material || ''} placeholder="e.g. Cotton, leather, wool" onChangeText={(value) => updateGarment(garment.id, { material: value || undefined })} />
            <Field label="Style tags" value={garment.styleTags || ''} placeholder="e.g. Goth, minimalist, vintage" onChangeText={(value) => updateGarment(garment.id, { styleTags: value || undefined })} />
            <Field label="Price" value={garment.price || ''} placeholder="Optional" keyboardType="decimal-pad" onChangeText={(value) => updateGarment(garment.id, { price: value || undefined })} />

            <View className="gap-2">
              <Text className="font-semibold text-foreground">Ownership / source</Text>
              <View className="flex-row flex-wrap gap-2">
                {sourceTypes.map((sourceType) => (
                  <Pressable key={sourceType} accessibilityRole="button" accessibilityState={{ selected: garment.sourceType === sourceType }} className={`rounded-full border px-4 py-3 ${garment.sourceType === sourceType ? 'border-primary bg-primary' : 'border-border bg-surface'}`} onPress={() => updateGarment(garment.id, { sourceType })}>
                    <Text className={garment.sourceType === sourceType ? 'font-semibold capitalize text-primary-foreground' : 'font-semibold capitalize text-foreground'}>{sourceType}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        ))}

        <Pressable accessibilityRole="button" accessibilityLabel="Add another garment" className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => setGarments((current) => [...current, emptyGarment()])}>
          <Text className="font-semibold text-foreground">Add another garment</Text>
        </Pressable>
        <Pressable accessibilityRole="button" className="items-center rounded-full bg-primary px-5 py-4" onPress={continueToPreview}>
          <Text className="font-semibold text-primary-foreground">Preview FitCheck</Text>
        </Pressable>
      </ScrollView>
    </ScreenShell>
  );
}

type FieldProps = {
  label: string;
  value: string;
  placeholder: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'default' | 'decimal-pad';
};

function Field({ label, value, placeholder, onChangeText, keyboardType = 'default' }: FieldProps) {
  return (
    <View className="gap-2">
      <Text className="font-semibold text-foreground">{label}</Text>
      <TextInput accessibilityLabel={label} className="rounded-2xl border border-border bg-surface px-4 py-4 text-foreground" placeholder={placeholder} placeholderTextColor="#71717a" value={value} keyboardType={keyboardType} onChangeText={onChangeText} />
    </View>
  );
}

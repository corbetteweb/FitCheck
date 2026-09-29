import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { brands, productsForGarment, retailers, searchCatalog, storeLocationsForRetailer } from '@/features/catalog/catalog';
import { type GarmentDraft, useFitCheck } from '@/features/fitcheck/FitCheckContext';

const categories = ['Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory'];
const sourceTypes: GarmentDraft['sourceType'][] = ['owned', 'new', 'thrifted', 'borrowed'];

function emptyGarment(): GarmentDraft {
  return { id: `garment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, category: 'Top' };
}

export default function CategorizeScreen() {
  const { imageUri } = useLocalSearchParams<{ imageUri?: string }>();
  const { draft, setDraftImage, setDraftGarments } = useFitCheck();
  const resolvedImageUri = draft.imageUri || imageUri;
  const [garments, setGarments] = useState<GarmentDraft[]>(draft.garments.length ? draft.garments : [emptyGarment()]);
  const [selectedGarmentId, setSelectedGarmentId] = useState<string>(garments[0]?.id || '');

  if (!resolvedImageUri) {
    return <ScreenShell eyebrow="New outfit" title="Photo required" description="Add a photo before categorizing your outfit."><Pressable className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/capture')}><Text className="font-semibold text-primary-foreground">Add a photo</Text></Pressable></ScreenShell>;
  }

  const updateGarment = (id: string, patch: Partial<GarmentDraft>) => setGarments((current) => current.map((garment) => (garment.id === id ? { ...garment, ...patch } : garment)));
  const removeGarment = (id: string) => setGarments((current) => {
    if (current.length === 1) return current;
    const next = current.filter((garment) => garment.id !== id);
    if (selectedGarmentId === id) setSelectedGarmentId(next[0]?.id || '');
    return next;
  });
  const tagSelectedGarment = (x: number, y: number) => {
    if (!selectedGarmentId) return;
    updateGarment(selectedGarmentId, { imageTag: { x, y } });
  };
  const continueToPreview = () => {
    if (!draft.imageUri) setDraftImage(resolvedImageUri);
    setDraftGarments(garments);
    router.push('/post-preview');
  };

  return (
    <ScreenShell eyebrow="Step 3 of 4" title="What are you wearing?" description="Tag each garment. Choose a catalog match when one exists, or keep your own entry when it does not.">
      <View className="gap-5">
        <View className="gap-3">
          <Text className="font-semibold text-foreground">Tag items in the photo</Text>
          <Text className="text-sm leading-5 text-subtle">Select a garment below, then tap that item in the photo. Each numbered marker is linked to that garment's details.</Text>
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel="Outfit photo. Tap to place the selected garment tag."
            className="relative overflow-hidden rounded-card bg-muted"
            onPress={(event) => {
              const { locationX, locationY } = event.nativeEvent;
              const { width, height } = event.currentTarget.measure ? { width: 0, height: 0 } : { width: 0, height: 0 };
              void width; void height;
            }}
          >
            <View
              className="relative"
              onLayout={(event) => {
                // Layout dimensions are captured on the view for normalized marker placement.
                const target = event.currentTarget as typeof event.currentTarget & { __tagLayout?: { width: number; height: number } };
                target.__tagLayout = event.nativeEvent.layout;
              }}
              onTouchEnd={(event) => {
                const target = event.currentTarget as typeof event.currentTarget & { __tagLayout?: { width: number; height: number } };
                const layout = target.__tagLayout;
                if (!layout?.width || !layout?.height) return;
                tagSelectedGarment(
                  Math.max(0, Math.min(1, event.nativeEvent.locationX / layout.width)),
                  Math.max(0, Math.min(1, event.nativeEvent.locationY / layout.height)),
                );
              }}
            >
              <Image source={{ uri: resolvedImageUri }} resizeMode="cover" className="aspect-[3/4] w-full" accessibilityLabel="Outfit being tagged" />
              {garments.map((garment, index) => garment.imageTag ? (
                <View
                  key={`tag-${garment.id}`}
                  pointerEvents="none"
                  className={`absolute h-9 w-9 items-center justify-center rounded-full border-2 border-white ${selectedGarmentId === garment.id ? 'bg-primary' : 'bg-foreground'}`}
                  style={{
                    left: `${garment.imageTag.x * 100}%`,
                    top: `${garment.imageTag.y * 100}%`,
                    transform: [{ translateX: -18 }, { translateY: -18 }],
                  }}
                >
                  <Text className="font-bold text-primary-foreground">{index + 1}</Text>
                </View>
              ) : null)}
            </View>
          </Pressable>
          <View className="flex-row flex-wrap gap-2">
            {garments.map((garment, index) => (
              <Pressable
                key={`selector-${garment.id}`}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedGarmentId === garment.id }}
                className={`rounded-full border px-4 py-3 ${selectedGarmentId === garment.id ? 'border-primary bg-primary' : 'border-border bg-surface'}`}
                onPress={() => setSelectedGarmentId(garment.id)}
              >
                <Text className={selectedGarmentId === garment.id ? 'font-semibold text-primary-foreground' : 'font-semibold text-foreground'}>
                  {index + 1}. {garment.productName || garment.category}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {garments.map((garment, index) => {
          const productSuggestions = searchCatalog(productsForGarment(garment.brandId, garment.category), garment.productName || '');
          const locationSuggestions = searchCatalog(storeLocationsForRetailer(garment.retailerId), garment.customStoreLocationName || '');

          return (
            <View key={garment.id} className={`gap-4 rounded-card border bg-surface p-5 ${selectedGarmentId === garment.id ? 'border-primary' : 'border-border'}`}>
              <View className="flex-row items-center justify-between gap-3">
                <Pressable accessibilityRole="button" onPress={() => setSelectedGarmentId(garment.id)}><Text className="text-lg font-semibold text-foreground">Garment {index + 1}{garment.imageTag ? ' · Tagged' : ' · Tap photo to tag'}</Text></Pressable>
                {garments.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel={`Remove garment ${index + 1}`} onPress={() => removeGarment(garment.id)}><Text className="font-semibold text-danger">Remove</Text></Pressable> : null}
              </View>

              <View className="gap-2">
                <Text className="font-semibold text-foreground">Category</Text>
                <View className="flex-row flex-wrap gap-2">{categories.map((option) => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: garment.category === option }} className={`rounded-full border px-4 py-3 ${garment.category === option ? 'border-primary bg-primary' : 'border-border bg-surface'}`} onPress={() => updateGarment(garment.id, { category: option, productId: undefined, productName: undefined })}><Text className={garment.category === option ? 'font-semibold text-primary-foreground' : 'font-semibold text-foreground'}>{option}</Text></Pressable>)}</View>
              </View>

              <CatalogField label="Brand" value={garment.customBrandName || ''} placeholder="Search brands or enter your own" suggestions={searchCatalog(brands, garment.customBrandName || '')} onChangeText={(value) => updateGarment(garment.id, { brandId: undefined, customBrandName: value || undefined, productId: undefined })} onSelect={(item) => updateGarment(garment.id, { brandId: item.id, customBrandName: item.name, productId: undefined, productName: undefined })} />
              <CatalogField label="Store or retailer" value={garment.customRetailerName || ''} placeholder="Search stores or enter your own" suggestions={searchCatalog(retailers, garment.customRetailerName || '')} onChangeText={(value) => updateGarment(garment.id, { retailerId: undefined, customRetailerName: value || undefined, storeLocationId: undefined, customStoreLocationName: undefined })} onSelect={(item) => updateGarment(garment.id, { retailerId: item.id, customRetailerName: item.name, storeLocationId: undefined, customStoreLocationName: undefined })} />
              <CatalogField label="Store location" value={garment.customStoreLocationName || ''} placeholder="Online or a specific location" suggestions={locationSuggestions} onChangeText={(value) => updateGarment(garment.id, { storeLocationId: undefined, customStoreLocationName: value || undefined })} onSelect={(item) => updateGarment(garment.id, { storeLocationId: item.id, customStoreLocationName: item.name })} />
              <CatalogField label="Product or item name" value={garment.productName || ''} placeholder="Search matching products or enter your own" suggestions={productSuggestions} onChangeText={(value) => updateGarment(garment.id, { productId: undefined, productName: value || undefined })} onSelect={(item) => updateGarment(garment.id, { productId: item.id, productName: item.name })} />
              <Field label="Color" value={garment.color || ''} placeholder="Optional" onChangeText={(value) => updateGarment(garment.id, { color: value || undefined })} />
              <Field label="Material" value={garment.material || ''} placeholder="e.g. Cotton, leather, wool" onChangeText={(value) => updateGarment(garment.id, { material: value || undefined })} />
              <Field label="Style tags" value={garment.styleTags || ''} placeholder="e.g. Goth, minimalist, vintage" onChangeText={(value) => updateGarment(garment.id, { styleTags: value || undefined })} />
              <Field label="Price" value={garment.price || ''} placeholder="Optional" keyboardType="decimal-pad" onChangeText={(value) => updateGarment(garment.id, { price: value || undefined })} />

              <View className="gap-2">
                <Text className="font-semibold text-foreground">Ownership / source</Text>
                <View className="flex-row flex-wrap gap-2">{sourceTypes.map((sourceType) => <Pressable key={sourceType} accessibilityRole="button" accessibilityState={{ selected: garment.sourceType === sourceType }} className={`rounded-full border px-4 py-3 ${garment.sourceType === sourceType ? 'border-primary bg-primary' : 'border-border bg-surface'}`} onPress={() => updateGarment(garment.id, { sourceType })}><Text className={garment.sourceType === sourceType ? 'font-semibold capitalize text-primary-foreground' : 'font-semibold capitalize text-foreground'}>{sourceType}</Text></Pressable>)}</View>
              </View>
            </View>
          );
        })}

        <Pressable accessibilityRole="button" accessibilityLabel="Add another garment" className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => {
          const garment = emptyGarment();
          setGarments((current) => [...current, garment]);
          setSelectedGarmentId(garment.id);
        }}><Text className="font-semibold text-foreground">Add another garment</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Preview outfit" className="items-center rounded-full bg-primary px-5 py-4" onPress={continueToPreview}><Text className="font-semibold text-primary-foreground">Preview outfit</Text></Pressable>
      </View>
    </ScreenShell>
  );
}

type FieldProps = { label: string; value: string; placeholder: string; onChangeText: (value: string) => void; keyboardType?: 'default' | 'decimal-pad' };
function Field({ label, value, placeholder, onChangeText, keyboardType = 'default' }: FieldProps) {
  return <View className="gap-2"><Text className="font-semibold text-foreground">{label}</Text><TextInput accessibilityLabel={label} className="rounded-2xl border border-border bg-surface px-4 py-4 text-foreground" placeholder={placeholder} placeholderTextColor="#71717a" value={value} keyboardType={keyboardType} onChangeText={onChangeText} /></View>;
}

type CatalogItem = { id: string; name: string };
type CatalogFieldProps = FieldProps & { suggestions: CatalogItem[]; onSelect: (item: CatalogItem) => void };
function CatalogField({ label, value, placeholder, onChangeText, suggestions, onSelect }: CatalogFieldProps) {
  return (
    <View className="gap-2">
      <Field label={label} value={value} placeholder={placeholder} onChangeText={onChangeText} />
      {value.trim() && suggestions.length ? (
        <View accessibilityRole="menu" className="overflow-hidden rounded-2xl border border-border bg-background">
          {suggestions.map((item) => <Pressable key={item.id} accessibilityRole="menuitem" className="border-b border-border px-4 py-3 last:border-b-0" onPress={() => onSelect(item)}><Text className="font-semibold text-foreground">{item.name}</Text><Text className="text-xs text-subtle">Catalog match</Text></Pressable>)}
        </View>
      ) : value.trim() ? <Text className="text-xs text-subtle">No catalog match yet. Your entry will be kept as a custom value.</Text> : null}
    </View>
  );
}

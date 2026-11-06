import { materialPercentageError } from '@fitcheck/catalog';
import { GarmentDetailsFields, LabelScanner } from '@/components/outfit/GarmentDetailsFields';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ErrorNotice } from '@/components/ErrorNotice';
import { PhotoThumbnails, TagMarker } from '@/components/outfit/PhotoGallery';
import { OutfitPhoto } from '@/components/OutfitPhoto';
import { ScreenShell } from '@/components/ScreenShell';
import type { CatalogSearchParams } from '@/features/catalog/catalogService';
import { useCatalogSearch } from '@/features/catalog/useCatalogSearch';
import { type AppError, describeAppError, toAppError } from '@/features/errors/appError';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { reuseWardrobeItem, itemPhotoProblem, addImage, describeImage, garmentName, type GarmentDraft, garmentsOnImage, imageLabel, makeCover, MAX_IMAGE_DESCRIPTION, MAX_OUTFIT_IMAGES, moveImage, newImageId, type OutfitImage, regionName, removeImage, tagImageId } from '@/features/fitcheck/outfits';
import { type PhotoSource, pickOutfitPhoto } from '@/features/photos/pickOutfitPhoto';

const categories = ['Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory'];
const sourceTypes: GarmentDraft['sourceType'][] = ['owned', 'new', 'thrifted', 'borrowed'];

// A non-pointer way to tag: each region places the marker at its centre.
const TAG_REGIONS = [
  ['Top left', 'Top centre', 'Top right'],
  ['Middle left', 'Centre', 'Middle right'],
  ['Bottom left', 'Bottom centre', 'Bottom right'],
].flatMap((row, rowIndex) => row.map((label, columnIndex) => ({ label, x: (columnIndex * 2 + 1) / 6, y: (rowIndex * 2 + 1) / 6 })));

function selectedPrefix(selected: boolean) {
  return selected ? '✓ ' : '';
}

/** Quick descriptions for the usual kinds of outfit photo. */
const PHOTO_KINDS = ['Worn', 'On a hanger', 'Laid flat', 'Close-up'];

function SmallButton({ label, accessibilityLabel, onPress, danger = false, disabled = false }: { label: string; accessibilityLabel?: string; onPress: () => void; danger?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityState={{ disabled }} disabled={disabled} className={`min-h-11 justify-center rounded-full border bg-background px-4 py-2 ${danger ? 'border-danger' : 'border-control-border'}`} onPress={onPress}>
      <Text className={`text-sm font-semibold ${danger ? 'text-danger' : 'text-foreground'}`}>{label}</Text>
    </Pressable>
  );
}

function emptyGarment(): GarmentDraft {
  return { id: `garment-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, category: 'Top' };
}

export default function CategorizeScreen() {
  const { isHydrated } = useFitCheck();
  // The form seeds itself from the saved draft, so wait until that draft has loaded.
  if (!isHydrated) return <ScreenShell eyebrow="Step 3 of 4" title="Loading your outfit" description="Restoring your saved outfit details." />;
  return <CategorizeForm />;
}

function CategorizeForm() {
  const { imageUri } = useLocalSearchParams<{ imageUri?: string }>();
  const { draft, setDraft, inventory } = useFitCheck();
  const reusableItems = inventory.map(item => ({ garment: item.garment, fit: { id: 'inventory-' + item.id, closetId: item.closetId, visibility: 'private' as const, publishedAt: '', images: [item.photo], garments: [{ ...item.garment, flatLayImageId: item.photo.id }] } }));

  // A photo passed in starts a new outfit; without one we are resuming the saved draft.
  const isNewPhoto = Boolean(imageUri && !draft.images.some((image) => image.uri === imageUri));
  const [images, setImages] = useState<OutfitImage[]>(() => (isNewPhoto && imageUri ? addImage([], imageUri) : draft.images));
  const [flowStartedAt] = useState(() => draft.flowStartedAt ?? new Date().toISOString());
  const [garments, setGarments] = useState<GarmentDraft[]>(!isNewPhoto && draft.garments.length ? draft.garments : [emptyGarment()]);
  const [selectedGarmentId, setSelectedGarmentId] = useState<string>(garments[0]?.id || '');
  const [activeImageId, setActiveImageId] = useState(images[0]?.id);
  const [imageLayout, setImageLayout] = useState({ width: 0, height: 0 });
  const [announcement, setAnnouncement] = useState('');
  const [validationError, setValidationError] = useState('');
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const [picking, setPicking] = useState<PhotoSource>();
  const [pickError, setPickError] = useState<{ error: AppError; source: PhotoSource }>();

  useEffect(() => {
    if (isNewPhoto) setDraft({ images, garments, flowStartedAt });
    // Only on arrival: later renders see the draft already updated.
  }, []);

  // Autosave photos and garment details so closing the app or losing the screen never loses them.
  useEffect(() => {
    const timer = setTimeout(() => setDraft({ images, garments, flowStartedAt }), 300);
    return () => clearTimeout(timer);
  }, [images, garments, setDraft]);

  const activeIndex = Math.max(0, images.findIndex((image) => image.id === activeImageId));
  const activeImage = images[activeIndex];

  if (!activeImage) {
    return <ScreenShell eyebrow="New outfit" title="Photo required" description="Add a photo before categorizing your outfit."><Pressable className="items-center rounded-full bg-primary px-5 py-4" onPress={() => router.replace('/capture')}><Text className="font-semibold text-primary-foreground">Add a photo</Text></Pressable></ScreenShell>;
  }

  const photoName = (index: number) => (images.length > 1 ? `photo ${index + 1}` : 'the photo');
  const tagStatus = (garment: GarmentDraft) => {
    const imageId = tagImageId(garment.imageTag, images);
    if (!imageId) return 'not tagged yet';
    return images.length > 1 ? `tagged on photo ${images.findIndex((image) => image.id === imageId) + 1}` : 'tagged';
  };
  const updateGarment = (id: string, patch: Partial<GarmentDraft>) => setGarments((current) => current.map((garment) => (garment.id === id ? { ...garment, ...patch } : garment)));
  const removeGarment = (id: string) => setGarments((current) => {
    if (current.length === 1) return current;
    const next = current.filter((garment) => garment.id !== id);
    if (selectedGarmentId === id) setSelectedGarmentId(next[0]?.id || '');
    return next;
  });
  const tagSelectedGarment = (x: number, y: number) => {
    if (!selectedGarmentId) return;
    updateGarment(selectedGarmentId, { imageTag: { x, y, imageId: activeImage.id } });
    const index = garments.findIndex((garment) => garment.id === selectedGarmentId);
    setAnnouncement(`Garment ${index + 1} tagged at ${regionName({ x, y })} of ${photoName(activeIndex)}.`);
  };
  const selectedIndex = garments.findIndex((garment) => garment.id === selectedGarmentId);
  const selectedGarment = garments[selectedIndex];
  const selectedOnThisPhoto = Boolean(selectedGarment?.imageTag && tagImageId(selectedGarment.imageTag, images) === activeImage.id);
  const fieldSuffix = (index: number) => (garments.length > 1 ? `, garment ${index + 1}` : '');
  const continueToPreview = () => {
    const photoProblem = itemPhotoProblem({ images, garments });
    if (photoProblem) { setValidationError(photoProblem); return; }
    const invalid = garments.map((garment) => materialPercentageError(garment.material)).find(Boolean);
    if (invalid) { setValidationError(invalid); return; }
    setValidationError('');
    setDraft({ images, garments });
    router.push('/post-preview');
  };

  const showPhoto = (imageId: string) => {
    setActiveImageId(imageId);
    setConfirmingRemove(false);
  };
  const addPhoto = async (source: PhotoSource) => {
    setPicking(source);
    setPickError(undefined);
    try {
      const uri = await pickOutfitPhoto(source);
      if (!uri) return;
      const image = { id: newImageId(), uri };
      setImages((current) => addImage(current, image.uri, image.id));
      setActiveImageId(image.id);
      setAnnouncement(`Photo ${images.length + 1} added.`);
    } catch (caught) {
      setPickError({ source, error: toAppError(caught) });
    } finally {
      setPicking(undefined);
    }
  };
  const reorder = (next: OutfitImage[], message: string) => {
    setImages(next);
    setAnnouncement(message);
  };
  const removeActivePhoto = () => {
    const next = removeImage({ images, garments }, activeImage.id);
    setImages(next.images);
    setGarments(next.garments);
    setActiveImageId(next.images[Math.min(activeIndex, next.images.length - 1)]?.id);
    setConfirmingRemove(false);
    setAnnouncement(`Photo ${activeIndex + 1} removed. Garments tagged on it are no longer tagged.`);
  };
  const taggedOnActive = garmentsOnImage(garments, activeImage.id, images).length;

  return (
    <ScreenShell eyebrow="Step 3 of 4" title="What are you wearing?" description="Add photos, then tag each garment. Choose a catalog match when one exists, or keep your own entry when it does not.">
      <View className="gap-5">
        <View className="gap-3">
          <Text accessibilityRole="header" className="font-semibold text-foreground">Photos ({images.length} of {MAX_OUTFIT_IMAGES})</Text>
          <Text className="text-sm leading-5 text-subtle">Keep a full outfit photo first as the cover. Add a separate flat-lay photo of each clothing item and accessory, then assign it below.</Text>
          <PhotoThumbnails
            images={images}
            activeId={activeImage.id}
            onSelect={showPhoto}
            detail={(image) => {
              const count = garmentsOnImage(garments, image.id, images).length;
              return count ? `${count} ${count === 1 ? 'garment' : 'garments'} tagged` : undefined;
            }}
          />
          <View className="gap-2">
            <Text className="font-semibold text-foreground">Describe {photoName(activeIndex)}</Text>
            <TextInput
              accessibilityLabel={`Description of ${photoName(activeIndex)}, read by screen readers`}
              className="min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-foreground"
              placeholder="e.g. Worn, front view"
              placeholderTextColor="#71717a"
              maxLength={MAX_IMAGE_DESCRIPTION}
              value={activeImage.description ?? ''}
              onChangeText={(value) => setImages((current) => describeImage(current, activeImage.id, value))}
            />
            <View className="flex-row flex-wrap gap-2">
              {PHOTO_KINDS.map((kind) => {
                const isCurrent = activeImage.description === kind;
                return (
                  <Pressable key={kind} accessibilityRole="button" accessibilityLabel={`Describe as ${kind.toLowerCase()}`} accessibilityState={{ selected: isCurrent }} className={`min-h-11 justify-center rounded-full border px-4 py-2 ${isCurrent ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`} onPress={() => setImages((current) => describeImage(current, activeImage.id, kind))}>
                    <Text className={`text-sm font-semibold ${isCurrent ? 'text-primary-foreground' : 'text-foreground'}`}>{selectedPrefix(isCurrent)}{kind}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          {images.length > 1 ? (
            <View className="flex-row flex-wrap gap-2">
              {activeIndex > 0 ? <SmallButton label="Make cover" accessibilityLabel={`Make photo ${activeIndex + 1} the cover`} onPress={() => { reorder(makeCover(images, activeImage.id), `Photo ${activeIndex + 1} is now the cover, photo 1.`); }} /> : null}
              {activeIndex > 0 ? <SmallButton label="Move earlier" accessibilityLabel={`Move photo ${activeIndex + 1} earlier`} onPress={() => reorder(moveImage(images, activeImage.id, -1), `Moved to photo ${activeIndex}.`)} /> : null}
              {activeIndex < images.length - 1 ? <SmallButton label="Move later" accessibilityLabel={`Move photo ${activeIndex + 1} later`} onPress={() => reorder(moveImage(images, activeImage.id, 1), `Moved to photo ${activeIndex + 2}.`)} /> : null}
              {!confirmingRemove ? <SmallButton label="Remove photo" accessibilityLabel={`Remove photo ${activeIndex + 1}`} danger onPress={() => setConfirmingRemove(true)} /> : null}
            </View>
          ) : null}
          {confirmingRemove ? (
            <View accessibilityRole="alert" className="gap-3 rounded-card border border-danger bg-surface p-4">
              <Text className="font-semibold text-foreground">Remove photo {activeIndex + 1}?</Text>
              <Text className="text-sm leading-5 text-foreground">{taggedOnActive ? `${taggedOnActive} ${taggedOnActive === 1 ? 'garment is' : 'garments are'} tagged on it and will need tagging again. Their details stay.` : 'No garments are tagged on it.'}</Text>
              <View className="flex-row flex-wrap gap-3">
                <SmallButton label="Remove" accessibilityLabel={`Remove photo ${activeIndex + 1} from this outfit`} danger onPress={removeActivePhoto} />
                <SmallButton label="Keep photo" onPress={() => setConfirmingRemove(false)} />
              </View>
            </View>
          ) : null}
          {images.length < MAX_OUTFIT_IMAGES ? (
            <View className="flex-row flex-wrap gap-2">
              <SmallButton label={picking === 'camera' ? 'Opening camera…' : 'Take another photo'} disabled={Boolean(picking)} onPress={() => void addPhoto('camera')} />
              <SmallButton label={picking === 'library' ? 'Opening photos…' : 'Add from library'} disabled={Boolean(picking)} onPress={() => void addPhoto('library')} />
            </View>
          ) : <Text className="text-sm text-subtle">An outfit can have up to {MAX_OUTFIT_IMAGES} photos.</Text>}
          {pickError ? (
            <ErrorNotice
              {...describeAppError(pickError.error, { action: pickError.source === 'camera' ? 'open your camera' : 'open your photos' })}
              onRetry={() => void addPhoto(pickError.source)}
              isRetrying={Boolean(picking)}
            />
          ) : null}
        </View>

        <View className="gap-3">
          <Text accessibilityRole="header" className="font-semibold text-foreground">Tag items in {photoName(activeIndex)}</Text>
          <Text className="text-sm leading-5 text-subtle">Select a garment below, then tap that item in the photo or choose its position. Each numbered marker is linked to that garment's details. Tag each garment on the photo that shows it best.</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${imageLabel(activeImage, activeIndex, images.length)}. Tap where garment ${selectedIndex + 1} is to tag it.`}
            accessibilityHint="Or use the position buttons below the photo."
            className="relative overflow-hidden rounded-card bg-muted"
            onLayout={(event) => setImageLayout(event.nativeEvent.layout)}
            onPress={(event) => {
              // Keyboard and switch activation have no pointer position; the position buttons cover those.
              if (!imageLayout.width || !imageLayout.height || !Number.isFinite(event.nativeEvent.locationX)) return;
              tagSelectedGarment(
                Math.max(0, Math.min(1, event.nativeEvent.locationX / imageLayout.width)),
                Math.max(0, Math.min(1, event.nativeEvent.locationY / imageLayout.height)),
              );
            }}
          >
            <OutfitPhoto uri={activeImage.uri} resizeMode="cover" className="aspect-[3/4] w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
            {garmentsOnImage(garments, activeImage.id, images).map(({ garment, number, tag }) => (
              <TagMarker key={`tag-${garment.id}`} number={number} tag={tag} layout={imageLayout} selected={selectedGarmentId === garment.id} />
            ))}
          </Pressable>
          {announcement ? <Text accessibilityLiveRegion="polite" role="status" className="text-sm text-subtle">{announcement}</Text> : null}
          <View className="flex-row flex-wrap gap-2">
            {garments.map((garment, index) => (
              <Pressable
                key={`selector-${garment.id}`}
                accessibilityRole="button"
                accessibilityLabel={`Garment ${index + 1}, ${garmentName(garment)}, ${tagStatus(garment)}`}
                accessibilityState={{ selected: selectedGarmentId === garment.id }}
                className={`min-h-11 justify-center rounded-full border px-4 py-3 ${selectedGarmentId === garment.id ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`}
                onPress={() => setSelectedGarmentId(garment.id)}
              >
                <Text className={selectedGarmentId === garment.id ? 'font-semibold text-primary-foreground' : 'font-semibold text-foreground'}>
                  {selectedPrefix(selectedGarmentId === garment.id)}{index + 1}. {garmentName(garment)}
                </Text>
              </Pressable>
            ))}
          </View>
          {selectedGarment?.imageTag && !selectedOnThisPhoto ? (
            <Text className="text-sm leading-5 text-subtle">Garment {selectedIndex + 1} is {tagStatus(selectedGarment)}. Tagging it here moves its tag to this photo.</Text>
          ) : null}
          {selectedGarment ? (
            <View className="gap-2">
              <Text className="font-semibold text-foreground">Or choose where garment {selectedIndex + 1} is</Text>
              <View className="flex-row flex-wrap gap-2">
                {TAG_REGIONS.map((region) => {
                  const isCurrent = Boolean(selectedOnThisPhoto && selectedGarment.imageTag && regionName(selectedGarment.imageTag) === region.label.toLowerCase());
                  return (
                    <Pressable
                      key={region.label}
                      accessibilityRole="button"
                      accessibilityLabel={`Tag garment ${selectedIndex + 1} at ${region.label.toLowerCase()}`}
                      accessibilityState={{ selected: isCurrent }}
                      className={`min-h-11 basis-[31%] grow items-center justify-center rounded-2xl border px-2 py-2 ${isCurrent ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`}
                      onPress={() => tagSelectedGarment(region.x, region.y)}
                    >
                      <Text className={`text-center text-xs font-semibold ${isCurrent ? 'text-primary-foreground' : 'text-foreground'}`}>{selectedPrefix(isCurrent)}{region.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>

        {reusableItems.length ? <View className="gap-3">
          <Text accessibilityRole="header" className="font-semibold text-foreground">Use an item from your wardrobe</Text>
          <Text className="text-sm text-subtle">Reuse its flat-lay photo and link this outfit to the same item. Remove any unused blank garment below.</Text>
          <View className="flex-row flex-wrap gap-2">
            {reusableItems.filter(({ garment }) => !garments.some(item => item.id === garment.id)).map(({ fit, garment }) => <SmallButton key={garment.id} label={garmentName(garment)} disabled={images.length >= MAX_OUTFIT_IMAGES} onPress={() => {
              const next = reuseWardrobeItem({ images, garments, flowStartedAt }, fit, garment.id);
              setImages(next.images); setGarments(next.garments); setSelectedGarmentId(garment.id);
              setAnnouncement('Added ' + garmentName(garment) + ' from your wardrobe.');
            }} />)}
          </View>
        </View> : null}
        {garments.map((garment, index) => {
          return (
            <View key={garment.id} className={`gap-4 rounded-card border bg-surface p-5 ${selectedGarmentId === garment.id ? 'border-primary' : 'border-border'}`}>
              <View className="flex-row items-center justify-between gap-3">
                <Pressable accessibilityRole="button" accessibilityLabel={`Garment ${index + 1}, ${tagStatus(garment)}. Select to tag it in the photo.`} accessibilityState={{ selected: selectedGarmentId === garment.id }} className="min-h-11 flex-1 justify-center" onPress={() => setSelectedGarmentId(garment.id)}><Text accessibilityRole="header" className="text-lg font-semibold text-foreground">Garment {index + 1} · {tagStatus(garment).replace(/^./, (letter) => letter.toUpperCase())}</Text></Pressable>
                {garments.length > 1 ? <Pressable accessibilityRole="button" accessibilityLabel={`Remove garment ${index + 1}`} className="min-h-11 min-w-11 items-center justify-center px-3" onPress={() => removeGarment(garment.id)}><Text className="font-semibold text-danger">Remove</Text></Pressable> : null}
              </View>

              <View className="gap-2">
                <Text className="font-semibold text-foreground">Category</Text>
                <View className="flex-row flex-wrap gap-2">{categories.map((option) => <Pressable key={option} accessibilityRole="button" accessibilityLabel={`${option}${fieldSuffix(index)}`} accessibilityState={{ selected: garment.category === option }} className={`min-h-11 justify-center rounded-full border px-4 py-3 ${garment.category === option ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`} onPress={() => updateGarment(garment.id, { category: option, productId: undefined, productName: undefined })}><Text className={garment.category === option ? 'font-semibold text-primary-foreground' : 'font-semibold text-foreground'}>{selectedPrefix(garment.category === option)}{option === 'Shoes' ? 'Footwear' : option}</Text></Pressable>)}</View>
              </View>

              <View className="gap-2">
                <Text className="font-semibold text-foreground">Flat-lay photo · required</Text>
                <Text className="text-sm text-subtle">Choose the photo showing only this item laid flat. Add photos above if needed.</Text>
                <View className="flex-row flex-wrap gap-2">
                  {images.slice(1).map((image, photoIndex) => <SmallButton key={image.id} label={selectedPrefix(garment.flatLayImageId === image.id) + 'Photo ' + (photoIndex + 2)} accessibilityLabel={'Use photo ' + (photoIndex + 2) + ' as flat lay for garment ' + (index + 1)} onPress={() => updateGarment(garment.id, { flatLayImageId: image.id })} />)}
                </View>
                {garment.flatLayImageId ? <OutfitPhoto uri={images.find(image => image.id === garment.flatLayImageId)?.uri} resizeMode="contain" style={{ width: '100%', height: 180 }} accessibilityLabel={'Flat lay of ' + garmentName(garment)} /> : <Text className="text-sm text-subtle">No flat-lay photo selected.</Text>}
              </View>
              <LabelScanner garment={garment} onChange={(patch) => updateGarment(garment.id, patch)} />
              <CatalogField label="Brand" labelSuffix={fieldSuffix(index)} selectedId={garment.brandId} value={garment.customBrandName || ''} placeholder="Search brands or enter your own" search={{ kind: 'brand', query: garment.customBrandName || '', category: garment.category, retailerId: garment.retailerId }} onChangeText={(value) => updateGarment(garment.id, { brandId: undefined, customBrandName: value || undefined, productId: undefined })} onSelect={(item) => updateGarment(garment.id, { brandId: item.id, customBrandName: item.name, productId: undefined, productName: undefined })} />
              <CatalogField label="Store or retailer" labelSuffix={fieldSuffix(index)} selectedId={garment.retailerId} value={garment.customRetailerName || ''} placeholder="Search stores or enter your own" search={{ kind: 'retailer', query: garment.customRetailerName || '', brandId: garment.brandId }} onChangeText={(value) => updateGarment(garment.id, { retailerId: undefined, customRetailerName: value || undefined, storeLocationId: undefined, customStoreLocationName: undefined })} onSelect={(item) => updateGarment(garment.id, { retailerId: item.id, customRetailerName: item.name, storeLocationId: undefined, customStoreLocationName: undefined })} />
              <CatalogField
                label="Store location"
                labelSuffix={fieldSuffix(index)}
                selectedId={garment.storeLocationId}
                value={garment.customStoreLocationName || ''}
                placeholder="Start typing a city, store, or Online"
                search={{ kind: 'location', query: garment.customStoreLocationName || '', retailerId: garment.retailerId }}
                onChangeText={(value) => updateGarment(garment.id, { storeLocationId: undefined, customStoreLocationName: value || undefined })}
                onSelect={(item) => updateGarment(garment.id, { storeLocationId: item.id, customStoreLocationName: item.name })}
                suggestionDetail={(item) => item.type === 'online' ? 'Online store' : [item.city, item.region, item.countryCode].filter(Boolean).join(', ') || 'Store location'}
              />
              <CatalogField label="Product or item name" labelSuffix={fieldSuffix(index)} selectedId={garment.productId} value={garment.productName || ''} placeholder="Search matching products or enter your own" search={{ kind: 'product', query: garment.productName || '', brandId: garment.brandId, category: garment.category }} onChangeText={(value) => updateGarment(garment.id, { productId: undefined, productName: value || undefined })} onSelect={(item) => updateGarment(garment.id, { productId: item.id, productName: item.name })} />
              <Field label="Color" labelSuffix={fieldSuffix(index)} value={garment.color || ''} placeholder="Optional" onChangeText={(value) => updateGarment(garment.id, { color: value || undefined })} />
              <GarmentDetailsFields garment={garment} onChange={(patch) => updateGarment(garment.id, patch)} />
              <Field label="Style tags" labelSuffix={fieldSuffix(index)} value={garment.styleTags || ''} placeholder="e.g. Goth, minimalist, vintage" onChangeText={(value) => updateGarment(garment.id, { styleTags: value || undefined })} />
              <Field label="Price" labelSuffix={fieldSuffix(index)} value={garment.price || ''} placeholder="Optional" keyboardType="decimal-pad" onChangeText={(value) => updateGarment(garment.id, { price: value || undefined })} />

              <View className="gap-2">
                <Text className="font-semibold text-foreground">Ownership / source</Text>
                <View className="flex-row flex-wrap gap-2">{sourceTypes.map((sourceType) => <Pressable key={sourceType} accessibilityRole="button" accessibilityLabel={`${sourceType}${fieldSuffix(index)}`} accessibilityState={{ selected: garment.sourceType === sourceType }} className={`min-h-11 justify-center rounded-full border px-4 py-3 ${garment.sourceType === sourceType ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`} onPress={() => updateGarment(garment.id, { sourceType })}><Text className={garment.sourceType === sourceType ? 'font-semibold capitalize text-primary-foreground' : 'font-semibold capitalize text-foreground'}>{selectedPrefix(garment.sourceType === sourceType)}{sourceType}</Text></Pressable>)}</View>
              </View>
            </View>
          );
        })}

        <Pressable accessibilityRole="button" accessibilityLabel="Add another garment" className="items-center rounded-full border border-border bg-surface px-5 py-4" onPress={() => {
          const garment = emptyGarment();
          setGarments((current) => [...current, garment]);
          setSelectedGarmentId(garment.id);
        }}><Text className="font-semibold text-foreground">Add another garment</Text></Pressable>
        {validationError ? <Text accessibilityRole="alert" className="text-danger">{validationError}</Text> : null}
        <Pressable accessibilityRole="button" accessibilityLabel="Preview outfit" className="items-center rounded-full bg-primary px-5 py-4" onPress={continueToPreview}><Text className="font-semibold text-primary-foreground">Preview outfit</Text></Pressable>
      </View>
    </ScreenShell>
  );
}

type FieldProps = { label: string; labelSuffix?: string; value: string; placeholder: string; onChangeText: (value: string) => void; keyboardType?: 'default' | 'decimal-pad' };
function Field({ label, labelSuffix = '', value, placeholder, onChangeText, keyboardType = 'default' }: FieldProps) {
  return <View className="gap-2"><Text className="font-semibold text-foreground">{label}</Text><TextInput accessibilityLabel={`${label}${labelSuffix}`} className="min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-foreground" placeholder={placeholder} placeholderTextColor="#71717a" value={value} keyboardType={keyboardType} onChangeText={onChangeText} /></View>;
}

type CatalogItem = { id: string; name: string; type?: string; city?: string; region?: string; countryCode?: string };
type CatalogFieldProps = FieldProps & { search: CatalogSearchParams; selectedId?: string; onSelect: (item: CatalogItem) => void; suggestionDetail?: (item: CatalogItem) => string };
function CatalogField({ label, labelSuffix = '', value, placeholder, onChangeText, search, selectedId, onSelect, suggestionDetail }: CatalogFieldProps) {
  const suggestions: CatalogItem[] = useCatalogSearch(search);
  const hasQuery = Boolean(value.trim());
  // Once a catalog entry is chosen the list closes; editing the text clears the match and reopens it.
  const status = !hasQuery ? '' : selectedId ? '✓ Catalog match selected.' : suggestions.length
    ? `${suggestions.length} catalog ${suggestions.length === 1 ? 'match' : 'matches'}.`
    : 'No catalog match yet. Your entry will be kept as a custom value.';

  return (
    <View className="gap-2">
      <Field label={label} labelSuffix={labelSuffix} value={value} placeholder={placeholder} onChangeText={onChangeText} />
      {status ? <Text accessibilityLiveRegion="polite" role="status" className="text-xs text-subtle">{status}</Text> : null}
      {hasQuery && !selectedId && suggestions.length ? (
        <View role="list" aria-label={`${label} suggestions${labelSuffix}`} className="overflow-hidden rounded-2xl border border-border bg-background">
          {suggestions.map((item) => {
            const detail = suggestionDetail?.(item) || 'Catalog match';
            return (
              <View key={item.id} role="listitem" className="border-b border-border last:border-b-0">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.name}, ${detail}`}
                accessibilityHint={`Uses this as the ${label.toLowerCase()}`}
                className="min-h-11 px-4 py-3"
                onPress={() => onSelect(item)}
              >
                <Text className="font-semibold text-foreground">{item.name}</Text>
                <Text className="text-xs text-subtle">{detail}</Text>
              </Pressable>
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

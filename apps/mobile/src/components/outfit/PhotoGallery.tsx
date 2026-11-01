import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { OutfitPhoto } from '@/components/OutfitPhoto';
import { garmentName, garmentsOnImage, type GarmentDraft, imageLabel, type ImageTag, type OutfitImage, regionName, tagImageId } from '@/features/fitcheck/outfits';

type Layout = { width: number; height: number };

/** Track keyboard focus, so focusable markers and thumbnails show a visible ring. */
function useFocusRing() {
  const [focused, setFocused] = useState(false);
  return { focused, focusProps: { onFocus: () => setFocused(true), onBlur: () => setFocused(false) } };
}

type MarkerProps = {
  number: number;
  tag: ImageTag;
  layout: Layout;
  selected?: boolean;
  /** Another garment is highlighted: this one steps back. */
  dimmed?: boolean;
  /** Shown beside a selected marker. */
  name?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
};

/**
 * A numbered marker on a photo. A selected marker is larger, with a thick ring, a soft halo
 * and the garment's name beside it, so the highlight never relies on colour alone. The photo
 * itself is never darkened or covered.
 */
export function TagMarker({ number, tag, layout, selected = false, dimmed = false, name, accessibilityLabel, onPress }: MarkerProps) {
  const { focused, focusProps } = useFocusRing();
  if (!layout.width || !layout.height) return null;
  const left = tag.x * layout.width;
  const top = tag.y * layout.height;
  const size = selected ? 48 : 36;
  // Touch area of at least 44 points around the visible dot.
  const target = Math.max(size, 44);
  const chipWidth = 168;
  const chipLeft = Math.max(8, Math.min(layout.width - chipWidth - 8, left - chipWidth / 2));
  const chipBelow = tag.y < 0.8;

  const dot = (
    <View
      // Keyboard focus turns the ring copper and thicker.
      className={`items-center justify-center rounded-full ${focused ? 'border-4 border-accent' : 'border-white'} ${selected ? 'h-12 w-12 border-4 bg-primary' : `h-9 w-9 ${focused ? '' : 'border-2'} bg-foreground`}`}
      style={dimmed && !focused ? { opacity: 0.55 } : undefined}
    >
      <Text className={`font-bold ${selected ? 'text-primary-foreground' : 'text-background'}`}>{number}</Text>
    </View>
  );

  return (
    <>
      {selected ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="absolute rounded-full border-2 border-white bg-primary/25"
          style={{ left: left - 44, top: top - 44, width: 88, height: 88 }}
        />
      ) : null}
      {onPress ? (
        <Pressable
          {...focusProps}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{ selected }}
          className="absolute items-center justify-center"
          style={{ left: left - target / 2, top: top - target / 2, width: target, height: target }}
          onPress={onPress}
        >
          {dot}
        </Pressable>
      ) : (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="absolute items-center justify-center"
          style={{ left: left - target / 2, top: top - target / 2, width: target, height: target }}
        >
          {dot}
        </View>
      )}
      {selected && name ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="absolute rounded-full border border-control-border bg-background px-3 py-1"
          style={{ left: chipLeft, width: chipWidth, ...(chipBelow ? { top: top + 30 } : { top: top - 62 }) }}
        >
          <Text numberOfLines={1} className="text-center text-sm font-semibold text-foreground">{number}. {name}</Text>
        </View>
      ) : null}
    </>
  );
}

type ThumbnailsProps = {
  images: OutfitImage[];
  activeId?: string;
  onSelect: (imageId: string) => void;
  /** Extra words for each thumbnail's label, e.g. "2 garments tagged". */
  detail?: (image: OutfitImage) => string | undefined;
};

/** The outfit's photos as small, selectable thumbnails. The first is the cover. */
export function PhotoThumbnails({ images, activeId, onSelect, detail }: ThumbnailsProps) {
  if (images.length < 2) return null;
  return (
    <View className="flex-row flex-wrap gap-2" role="list" aria-label="Outfit photos">
      {images.map((image, index) => (
        <View key={image.id} role="listitem">
          <Thumbnail image={image} index={index} count={images.length} active={image.id === activeId} detail={detail?.(image)} onPress={() => onSelect(image.id)} />
        </View>
      ))}
    </View>
  );
}

function Thumbnail({ image, index, count, active, detail, onPress }: { image: OutfitImage; index: number; count: number; active: boolean; detail?: string; onPress: () => void }) {
  const { focused, focusProps } = useFocusRing();
  return (
    <Pressable
      {...focusProps}
      accessibilityRole="button"
      accessibilityLabel={`Show ${imageLabel(image, index, count)}${detail ? `. ${detail}` : ''}`}
      accessibilityState={{ selected: active }}
      className={`overflow-hidden rounded-2xl ${focused ? 'border-4 border-accent' : active ? 'border-4 border-primary' : 'border-2 border-control-border'}`}
      onPress={onPress}
    >
      <OutfitPhoto uri={image.uri} resizeMode="cover" className="h-20 w-16 bg-muted" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
      {index === 0 ? (
        <View className="absolute bottom-0 left-0 right-0 bg-background/90 py-0.5">
          <Text className="text-center text-[10px] font-bold uppercase text-foreground">Cover</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

type GalleryProps = {
  images: OutfitImage[];
  garments: GarmentDraft[];
  /** The garment to highlight; the gallery shows the photo it is tagged on. */
  selectedGarmentId?: string;
  onSelectGarment?: (garmentId: string | undefined) => void;
  /** The editorial detail view provides its garment picker in the adjacent look summary. */
  showGarmentPicker?: boolean;
  compact?: boolean;
  /** The side that sits against the edge of its container: those corners are square, not rounded. */
  flushSide?: 'left' | 'right';
};

/**
 * An outfit's photos with the tagged garments marked. Selecting a garment (here, on a
 * marker, or from its details elsewhere) highlights it and switches to its photo.
 */
export function PhotoGallery({ images, garments, selectedGarmentId, onSelectGarment, showGarmentPicker = true, compact = false, flushSide }: GalleryProps) {
  const [activeId, setActiveId] = useState(images[0]?.id);
  const [layout, setLayout] = useState<Layout>({ width: 0, height: 0 });
  const [announcement, setAnnouncement] = useState('');
  const selectedIndex = garments.findIndex((garment) => garment.id === selectedGarmentId);
  const selected = garments[selectedIndex];
  const active = images.find((image) => image.id === activeId) ?? images[0];

  // Follow the highlighted garment to the photo it is tagged on, and say where it is.
  useEffect(() => {
    if (!selected) return;
    const imageId = tagImageId(selected.imageTag, images);
    const name = `Garment ${selectedIndex + 1}, ${garmentName(selected)}`;
    if (!imageId || !selected.imageTag) {
      setAnnouncement(`${name} is not marked on a photo.`);
      return;
    }
    setActiveId(imageId);
    const index = images.findIndex((image) => image.id === imageId);
    setAnnouncement(`${name}, highlighted ${images.length > 1 ? `on photo ${index + 1}, ` : ''}${regionName(selected.imageTag)}.`);
    // Only when the selection changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedGarmentId]);

  const flush = flushSide === 'left' ? { borderTopLeftRadius: 0, borderBottomLeftRadius: 0 } : flushSide === 'right' ? { borderTopRightRadius: 0, borderBottomRightRadius: 0 } : undefined;
  if (!active) return <OutfitPhoto compactFallback={compact} uri={undefined} className="aspect-[3/4] w-full rounded-card" style={flush} />;
  const activeIndex = images.indexOf(active);
  const onPhoto = garmentsOnImage(garments, active.id, images);

  return (
    <View className="gap-3">
      <View className="relative overflow-hidden rounded-card bg-muted" style={flush} onLayout={(event) => setLayout(event.nativeEvent.layout)}>
        <OutfitPhoto compactFallback={compact} uri={active.uri} resizeMode="cover" className="aspect-[3/4] w-full" accessibilityRole="image" accessibilityLabel={imageLabel(active, activeIndex, images.length)} />
        {onPhoto.map(({ garment, number, tag }) => (
          <TagMarker
            key={garment.id}
            number={number}
            tag={tag}
            layout={layout}
            selected={garment.id === selectedGarmentId}
            dimmed={Boolean(selected) && garment.id !== selectedGarmentId}
            name={compact ? undefined : garmentName(garment)}
            accessibilityLabel={`Garment ${number}, ${garmentName(garment)}, ${regionName(tag)}${garment.id === selectedGarmentId ? '. Highlighted; select to clear' : '. Select to highlight'}`}
            onPress={onSelectGarment ? () => onSelectGarment(garment.id === selectedGarmentId ? undefined : garment.id) : undefined}
          />
        ))}
      </View>
      {announcement ? <Text accessibilityLiveRegion="polite" role="status" className="text-sm text-subtle">{announcement}</Text> : null}
      <PhotoThumbnails
        images={images}
        activeId={active.id}
        onSelect={setActiveId}
        detail={(image) => {
          const count = garmentsOnImage(garments, image.id, images).length;
          return count ? `${count} ${count === 1 ? 'garment' : 'garments'} marked` : undefined;
        }}
      />
      {showGarmentPicker && onSelectGarment && garments.length ? (
        <View className="gap-2">
          <Text className="text-sm font-semibold text-foreground">Highlight a garment</Text>
          <View className="flex-row flex-wrap gap-2">
            {garments.map((garment, index) => {
              const isSelected = garment.id === selectedGarmentId;
              return (
                <Pressable
                  key={garment.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Garment ${index + 1}, ${garmentName(garment)}${garment.imageTag ? '' : ', not marked on a photo'}`}
                  accessibilityState={{ selected: isSelected }}
                  className={`min-h-11 justify-center rounded-full border px-4 py-2 ${isSelected ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`}
                  onPress={() => onSelectGarment(isSelected ? undefined : garment.id)}
                >
                  <Text className={`text-sm font-semibold ${isSelected ? 'text-primary-foreground' : 'text-foreground'}`}>{isSelected ? '✓ ' : ''}{index + 1}. {garmentName(garment)}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

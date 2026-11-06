import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, TextInput, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { ScreenShell } from '@/components/ScreenShell';
import { OutfitPhoto } from '@/components/OutfitPhoto';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { garmentName, newImageId, type WardrobeItem } from '@/features/fitcheck/outfits';
import { pickOutfitPhoto } from '@/features/photos/pickOutfitPhoto';

export default function WardrobeItemsScreen() {
  const { activeCloset } = useFitCheck();
  const { itemId } = useLocalSearchParams<{ itemId?: string }>();
  return <WardrobeItemsForm key={activeCloset.id + ':' + (itemId ?? '')} itemId={itemId} />;
}

function WardrobeItemsForm({ itemId }: { itemId?: string }) {
  const { inventory, activeCloset, saveItem, closetOutfits, isHydrated } = useFitCheck();
  const initial = inventory.find(item => item.id === itemId);
  const [editing, setEditing] = useState<WardrobeItem | undefined>(initial);
  const [name, setName] = useState(initial?.garment.productName ?? '');
  const [category, setCategory] = useState(initial?.garment.category ?? 'Top');
  const [photo, setPhoto] = useState<string | undefined>(initial?.photo.uri);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const reset = () => { setEditing(undefined); setName(''); setCategory('Top'); setPhoto(undefined); };
  const save = async () => {
    if (busy) return;
    if (!name.trim() || !photo) { setMessage('Add an item name and a flat-lay photo.'); return; }
    setBusy(true); setMessage('');
    try {
      const id = editing?.id ?? 'item-' + newImageId();
      const imageId = editing?.photo.id ?? newImageId();
      await saveItem({ id, closetId: activeCloset.id, photo: { id: imageId, uri: photo }, garment: { ...editing?.garment, id, category, productName: name.trim(), flatLayImageId: imageId } });
      reset(); setMessage('Item saved. Shared details are updated in this closet’s outfits.');
    } catch { setMessage('Could not save this item. Your changes are still here; try again.'); }
    finally { setBusy(false); }
  };
  return <ScreenShell title="Wardrobe items" description="Add clothing and accessories before building an outfit.">
    <View className="gap-4">
      <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">{editing ? 'Edit shared item details' : 'Add an item'}</Text>
      <TextInput accessibilityLabel="Item name" value={name} maxLength={100} onChangeText={setName} placeholder="Item name" className="min-h-11 rounded-xl border border-control-border bg-surface p-3 text-foreground" />
      <View className="flex-row flex-wrap gap-2">{['Top', 'Bottom', 'Dress', 'Shoes', 'Outerwear', 'Accessory'].map(value => <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected: category === value }} onPress={() => setCategory(value)} className="min-h-11 justify-center rounded-full border border-control-border px-4"><Text className="text-foreground">{category === value ? '✓ ' : ''}{value}</Text></Pressable>)}</View>
      {photo ? <OutfitPhoto uri={photo} resizeMode="contain" style={{ width: '100%', height: 220 }} accessibilityLabel="Item flat-lay preview" /> : null}
      {!editing ? <Pressable disabled={busy || !isHydrated} accessibilityRole="button" className="min-h-11 justify-center" onPress={async () => { setBusy(true); try { const uri = await pickOutfitPhoto('library'); if (uri) setPhoto(uri); } catch { setMessage('Could not open photos. Please try again.'); } finally { setBusy(false); } }}><Text className="text-foreground">Choose flat-lay photo</Text></Pressable> : <Text className="text-subtle">Name and category changes apply to every linked outfit. Existing outfit photos stay as recorded.</Text>}
      <Pressable disabled={busy || !isHydrated} accessibilityRole="button" onPress={() => void save()} className="min-h-11 items-center justify-center rounded-full bg-primary p-3"><Text className="text-primary-foreground">{busy ? 'Saving…' : 'Save item'}</Text></Pressable>
      {editing ? <Pressable accessibilityRole="button" onPress={reset} className="min-h-11 justify-center"><Text className="text-foreground">Cancel editing</Text></Pressable> : null}
      {message ? <Text accessibilityLiveRegion="polite" className="text-foreground">{message}</Text> : null}
      {inventory.map(item => <View key={item.id} className="gap-2 rounded-xl border border-border p-4">
        <OutfitPhoto uri={item.photo.uri} resizeMode="contain" style={{ width: '100%', height: 180 }} accessibilityLabel={garmentName(item.garment)} />
        <Text className="font-semibold text-foreground">{garmentName(item.garment)}</Text>
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setEditing(item); setName(item.garment.productName ?? ''); setCategory(item.garment.category); setPhoto(item.photo.uri); setMessage(''); }} className="min-h-11 justify-center"><Text className="text-foreground">Edit item</Text></Pressable>
        {closetOutfits.filter(fit => fit.garments.some(garment => garment.id === item.id)).map(fit => <Pressable key={fit.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/fit/[id]', params: { id: fit.id } })} className="min-h-11 justify-center"><Text className="text-foreground">View {fit.title || 'linked outfit'}</Text></Pressable>)}
      </View>)}
    </View>
  </ScreenShell>;
}

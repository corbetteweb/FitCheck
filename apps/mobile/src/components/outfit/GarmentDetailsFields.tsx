import { CONSTRUCTION_OPTIONS, FOOTWEAR_TYPES, METAL_OPTIONS, SIZE_SYSTEMS, exactMaterialOption, selectedMaterialOptions, materialPercentageError, parseClothingLabel, searchMaterialOptions } from '@fitcheck/catalog';
import { useRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import type { GarmentDraft } from '@/features/fitcheck/outfits';
import { scanLabel } from '@/features/labels/scanLabel';

function Entry({ label, value = '', onChange, multiline = false, placeholder }: { label: string; value?: string; onChange: (value: string) => void; multiline?: boolean; placeholder?: string }) {
  return <View className="gap-2"><Text className="font-semibold text-foreground">{label}</Text><TextInput accessibilityLabel={label} className="min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-3 text-foreground" value={value} onChangeText={onChange} multiline={multiline} maxLength={multiline ? 6000 : 500} placeholder={placeholder} placeholderTextColor="#71717a" /></View>;
}
function Choice({ label, selected = false, disabled = false, onPress }: { label: string; selected?: boolean; disabled?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected, disabled }} disabled={disabled} onPress={onPress} className={`min-h-11 justify-center rounded-full border px-4 py-3 ${selected ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`}><Text className={selected ? 'font-semibold text-primary-foreground' : 'font-semibold text-foreground'}>{label}</Text></Pressable>;
}

export function LabelScanner({ garment, onChange }: { garment: GarmentDraft; onChange: (patch: Partial<GarmentDraft>) => void }) {
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [error, setError] = useState('');
  const [text, setText] = useState<string>();
  const [brandId, setBrandId] = useState<string>();
  const [brandName, setBrandName] = useState('');
  const [message, setMessage] = useState('');
  const details = parseClothingLabel(text ?? '');
  const chosen = details.brands.find((brand) => brand.id === brandId);
  const percentageError = materialPercentageError(details.material);
  async function scan(source: 'camera' | 'library') {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError(''); setMessage('');
    try {
      const raw = await scanLabel(source);
      if (raw !== undefined) { setText(raw); setBrandId(undefined); setBrandName(''); }
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'Unable to scan. Try again or enter details manually.'); }
    finally { inFlight.current = false; setBusy(false); }
  }
  return <View className="gap-3 rounded-2xl border border-border bg-background p-4">
    <Text accessibilityRole="header" className="font-semibold text-foreground">Scan a clothing or footwear label</Text>
    <Text className="text-sm text-subtle">Photograph a brand tag, care label, shoe tongue or shoebox. The image is sent to Google Cloud Vision to read the text; Wearence does not save it with your outfit. Review details before applying.</Text>
    <View className="flex-row flex-wrap gap-2"><Choice label="Scan label with camera" disabled={busy} onPress={() => void scan('camera')} /><Choice label="Upload label photo" disabled={busy} onPress={() => void scan('library')} /></View>
    {busy ? <Text accessibilityLiveRegion="polite" className="text-subtle">Reading label…</Text> : null}
    {error ? <Text accessibilityRole="alert" className="text-danger">{error}</Text> : null}
    {message ? <Text accessibilityLiveRegion="polite" className="text-subtle">{message}</Text> : null}
    {text !== undefined ? <View className="gap-3">
      <Entry label="Review and correct scanned label text" value={text} multiline onChange={(value) => { setText(value); setBrandId(undefined); setBrandName(''); }} />
      <Text className="text-sm text-subtle">Choose a suggested brand or enter its name. A text match does not verify authenticity or identify an exact product.</Text>
      {details.brands.map((brand) => <View key={brand.id} className="gap-1"><Choice label={brand.name} selected={brandId === brand.id} onPress={() => { setBrandId(brand.id); setBrandName(brand.name); }} /><Text className="text-xs text-subtle">{brand.specialties.join(' · ')} · {brand.status === 'verified' ? 'Verified catalog entry' : 'Unverified catalog entry'}{brand.website ? ` · ${brand.website}` : ''}</Text></View>)}
      {!details.brands.length ? <Text className="text-sm text-subtle">No catalog brand matched. Enter the name below or keep the current brand.</Text> : null}
      <Entry label="Brand from label" value={brandName} onChange={(value) => { setBrandName(value); setBrandId(undefined); }} />
      <Text className="text-sm text-subtle">{[details.material && `Material: ${details.material}`, details.size && `Size: ${details.size}`, details.styleCode && `Style: ${details.styleCode}`, details.madeIn && `Made in: ${details.madeIn}`, details.careText && `Care: ${details.careText}`].filter(Boolean).join('\n') || 'No additional fields detected. You can enter them below.'}</Text>
      {percentageError ? <Text accessibilityRole="alert" className="text-danger">{percentageError} Correct the text above; for footwear, enter component materials below.</Text> : null}
      <Text className="text-xs text-subtle">Applying replaces the fields shown above and the brand if selected. Other existing details are kept.</Text>
      <View className="flex-row flex-wrap gap-2"><Choice label="Apply reviewed details" disabled={busy || Boolean(percentageError) || !text.trim()} onPress={() => {
        const patch: Partial<GarmentDraft> = {};
        if (brandName.trim()) { patch.brandId = chosen?.id; patch.customBrandName = brandName.trim(); patch.productId = undefined; }
        for (const key of ['material', 'size', 'styleCode', 'madeIn', 'careText'] as const) if (details[key]) patch[key] = details[key];
        onChange(patch); setText(undefined); setMessage('Reviewed details applied. You can edit every field below.');
      }} /><Choice label="Discard scan" onPress={() => setText(undefined)} /></View>
    </View> : null}
  </View>;
}

export function GarmentDetailsFields({ garment, onChange }: { garment: GarmentDraft; onChange: (patch: Partial<GarmentDraft>) => void }) {
  const [query, setQuery] = useState('');
  const error = materialPercentageError(garment.material);
  const selectedMaterials = selectedMaterialOptions(garment.material);
  const addMaterial = (name: string) => {
    if (!selectedMaterials.includes(name)) onChange({ material: garment.material?.trim() ? `${garment.material.trim()}, ${name}` : name });
  };
  const findMaterial = (value: string) => {
    setQuery(value);
    const match = exactMaterialOption(value);
    if (match) addMaterial(match);
  };
  const field = (key: keyof GarmentDraft, label: string, placeholder?: string) => <Entry key={key} label={label} value={String(garment[key] ?? '')} placeholder={placeholder} onChange={(value) => onChange({ [key]: value || undefined })} />;
  return <View className="gap-3">
    {field('material', 'Materials / fiber blend', 'e.g. 95% polyester, 5% elastane')}
    {error ? <Text accessibilityRole="alert" className="text-danger">{error}</Text> : null}
    {garment.category === 'Accessory' ? <View className="gap-2">
      <Text className="font-semibold text-foreground">Metals</Text>
      <View className="flex-row flex-wrap gap-2">{METAL_OPTIONS.map((name) => <Choice key={name} label={name} selected={selectedMaterials.includes(name)} onPress={() => addMaterial(name)} />)}</View>
      <Text className="text-xs text-subtle">For frames, jewellery, watches, buckles and other hardware. Tap to add a metal to the materials above.</Text>
    </View> : null}
    <Entry label="Find a material" value={query} onChange={findMaterial} placeholder="Polyester, rayon, lyocell, modal…" />
    <View className="flex-row flex-wrap gap-2">{searchMaterialOptions(query).map((name) => <Choice key={name} label={name} selected={selectedMaterials.includes(name)} onPress={() => addMaterial(name)} />)}</View>
    <Text className="text-xs text-subtle">Type a complete material name to select it automatically, or tap to add it. Edit the blend above. Percentages are optional; leave unknown amounts blank. You can also enter other materials.</Text>
    <Text className="font-semibold text-foreground">Fabric construction (optional)</Text>
    <View className="flex-row flex-wrap gap-2">{CONSTRUCTION_OPTIONS.map((name) => <Choice key={name} label={name} selected={garment.construction === name} onPress={() => onChange({ construction: garment.construction === name ? undefined : name })} />)}</View>
    {field('construction', 'Construction, other or unknown', 'e.g. poplin, ripstop or unknown')}
    <Text className="text-xs text-subtle">Construction is how the fabric is made, separate from its fibers: satin can be polyester and denim can be a cotton blend.</Text>
    {field('size', 'Size as printed on label', 'e.g. M, 10, 42')}
    <Text className="font-semibold text-foreground">Size system (optional)</Text>
    <View className="flex-row flex-wrap gap-2">{SIZE_SYSTEMS.map((system) => <Choice key={system} label={system} selected={garment.sizeSystem === system} onPress={() => onChange({ sizeSystem: garment.sizeSystem === system ? undefined : system })} />)}</View>
    {garment.category === 'Shoes' ? <View className="gap-3">
      <Text className="font-semibold text-foreground">Footwear type</Text>
      <View className="flex-row flex-wrap gap-2">{FOOTWEAR_TYPES.map((type) => <Choice key={type} label={type} selected={garment.footwearType === type} onPress={() => onChange({ footwearType: garment.footwearType === type ? undefined : type })} />)}</View>
      {field('upperMaterial', 'Upper material', 'e.g. leather or polyester mesh')}{field('liningMaterial', 'Lining material', 'e.g. textile or leather')}{field('soleMaterial', 'Sole material', 'e.g. rubber or EVA')}
    </View> : null}
    {field('styleCode', 'Model / style code')}{field('madeIn', 'Made in (from label)')}
    <Entry label="Care instructions from label" value={garment.careText} multiline onChange={(value) => onChange({ careText: value || undefined })} />
  </View>;
}

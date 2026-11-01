import { brands } from './data.ts';
import { fabricConstructions, materialFibers } from './materials.ts';
import type { Brand } from './types.ts';

export const FOOTWEAR_TYPES = ['Sneakers', 'Boots', 'Sandals', 'Loafers', 'Dress shoes', 'Heels', 'Flats', 'Slippers'] as const;
export const SIZE_SYSTEMS = ['US', 'UK', 'EU', 'CM', 'Other'] as const;
/** Metals for accessories (frames, jewellery, watches, buckles), with the spellings people type. */
export const METAL_OPTIONS = ['Titanium', 'Stainless steel', 'Sterling silver', 'Silver-plated', 'Gold', 'Gold-plated', 'Brass', 'Aluminium', 'Other metal'];
const METAL_ALIASES: Record<string, string[]> = {
  Titanium: ['beta titanium'],
  'Stainless steel': ['steel', 'surgical steel'],
  'Sterling silver': ['silver', '925 silver'],
  'Silver-plated': ['silver plated'],
  'Gold-plated': ['gold plated', 'gold vermeil'],
  Aluminium: ['aluminum'],
};
export const MATERIAL_OPTIONS = [...materialFibers.map((fiber) => fiber.name === 'Viscose' ? 'Rayon / viscose' : fiber.name), 'Hemp', 'Cashmere', 'Leather', 'Suede', 'Rubber', 'EVA', ...METAL_OPTIONS, 'Other / unknown'];
/** Fabric structure is recorded apart from fiber content: satin can be polyester, denim can be a blend. */
export const CONSTRUCTION_OPTIONS = fabricConstructions.map((construction) => construction.name);
export type LabelDetails = { text: string; brands: Brand[]; material?: string; size?: string; styleCode?: string; madeIn?: string; careText?: string };
const words = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Suggestions only. Whole-line/phrase matching avoids guessing a product or unknown brand. */
export function parseClothingLabel(raw: string): LabelDetails {
  const text = raw.slice(0, 6000).trim();
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const normalizedLines = lines.map(words);
  const candidates = brands.filter((brand) => !['inactive', 'merged'].includes(brand.status) && [brand.name, ...brand.aliases].some((name) => {
    const normalized = words(name);
    return normalized && normalizedLines.some((line) => line === normalized || (normalized.length >= 5 && (` ${line} `).includes(` ${normalized} `)));
  })).slice(0, 8);
  const materialLines = lines.filter((line) => /\d\s*%/.test(line));
  const field = (pattern: RegExp) => lines.map((line) => line.match(pattern)?.[1]?.trim()).find(Boolean);
  return {
    text, brands: candidates,
    material: materialLines.length ? materialLines.join(', ') : undefined,
    size: field(/^(?:size|talla|taille)\s*[:\-]?\s*(.+)$/i),
    styleCode: field(/^(?:style|model|article|sku)(?:\s*(?:no\.?|number|#))?\s*[:\-]?\s+(.+)$/i),
    madeIn: field(/^made in\s+(.+)$/i),
    careText: lines.filter((line) => /\b(wash|bleach|dry|iron|clean)\b/i.test(line)).join('\n') || undefined,
  };
}

/** Validate explicitly entered percentages; never fill in missing proportions. */
export function materialPercentageError(value = ''): string | undefined {
  const values = [...value.matchAll(/(-?\d+(?:[.,]\d+)?)\s*%/g)].map((match) => Number(match[1].replace(',', '.')));
  if (values.some((value) => value <= 0 || value > 100)) return 'Each material percentage must be greater than 0 and no more than 100.';
  if (values.reduce((sum, value) => sum + value, 0) > 100.001) return 'Material percentages cannot total more than 100%. Enter upper, lining and sole materials separately.';
  return undefined;
}

function materialAliases(name: string) {
  const fiber = materialFibers.find((item) => item.name === name || (item.name === 'Viscose' && name === 'Rayon / viscose'));
  return [name, ...(fiber ? [fiber.name, ...fiber.aliases] : []), ...(METAL_ALIASES[name] ?? [])];
}

/** Complete names and aliases only: a partial search must not change the blend. */
export function exactMaterialOption(query: string) {
  const normalized = words(query);
  if (!normalized) return undefined;
  return MATERIAL_OPTIONS.find((name) => materialAliases(name).some((alias) => words(alias) === normalized));
}

/** Recognize whole material names in blends, preferring specific names such as Merino wool. */
export function selectedMaterialOptions(value = '') {
  let remaining = ` ${words(value)} `;
  const selected = new Set<string>();
  const aliases = MATERIAL_OPTIONS.flatMap((name) => materialAliases(name).map((alias) => ({ name, phrase: words(alias) })))
    .sort((a, b) => b.phrase.length - a.phrase.length);
  for (const { name, phrase } of aliases) {
    const match = ` ${phrase} `;
    if (phrase && remaining.includes(match)) {
      selected.add(name);
      while (remaining.includes(match)) remaining = remaining.replace(match, ' ');
    }
  }
  return MATERIAL_OPTIONS.filter((name) => selected.has(name));
}

export function searchMaterialOptions(query: string) {
  const normalized = words(query);
  return MATERIAL_OPTIONS.filter((name) => materialAliases(name).some((alias) => words(alias).includes(normalized)));
}

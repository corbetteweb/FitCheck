/**
 * Shared style vocabulary for posts, creators and member interests. Tags describe
 * clothing and aesthetics only; nothing here encodes, or should be used to infer, a
 * member's religion, gender identity, body or other sensitive traits.
 *
 * Care/repair belongs to Wearence knowledge + garment lifecycle, not style identity.
 */
export const STYLE_TAGS = {
  goth: 'Goth',
  streetwear: 'Streetwear',
  preppy: 'Preppy',
  vintage: 'Vintage',
  modest: 'Modest',
  formal: 'Formal & occasion',
  workwear: 'Workwear',
  athletic: 'Athletic',
  'avant-garde': 'Avant-garde',
  minimalist: 'Minimalist',
  maximalist: 'Maximalist',
  menswear: 'Menswear',
  womenswear: 'Womenswear',
  unisex: 'Unisex',
  tailored: 'Tailored',
  denim: 'Denim',
  layering: 'Layering',
  craft: 'Craft & makers',
} as const;

export type StyleTag = keyof typeof STYLE_TAGS;

export function styleTagLabel(tag: StyleTag) {
  return STYLE_TAGS[tag];
}

export const brand = {
  /**
   * Working public product identity. Keep public-facing brand copy here so a
   * future rebrand does not require changing domain models, routes, or feature code.
   */
  name: 'Wearence',
  shortName: 'Wearence',
  tagline: 'Fashion has a life.',
  home: {
    eyebrow: 'Wearence',
    title: 'Your style, in motion.',
    description:
      'A social feed for real outfits, useful feedback, and the pieces people actually choose to wear.',
    trendingDescription:
      'Discover outfits earning constructive reactions across Wearence.',
  },
  permissions: {
    photos: 'Wearence uses your photos so you can choose an outfit to share.',
    camera: 'Wearence uses your camera so you can capture an outfit to share.',
  },
} as const;

export type BrandConfig = typeof brand;

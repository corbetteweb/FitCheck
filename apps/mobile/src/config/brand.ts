export const brand = {
  /**
   * Working product identity. Keep public-facing brand copy here so a future
   * rebrand does not require changing domain models, routes, or feature code.
   */
  name: 'FitCheck',
  shortName: 'FitCheck',
  tagline: 'Fashion has a life.',
  home: {
    eyebrow: 'FitCheck',
    title: 'Your style, in motion.',
    description:
      'A social feed for real outfits, useful feedback, and the pieces people actually choose to wear.',
    trendingDescription:
      'Discover outfits earning constructive reactions across FitCheck.',
  },
  permissions: {
    photos: 'FitCheck uses your photos so you can choose an outfit to share.',
    camera: 'FitCheck uses your camera so you can capture an outfit to share.',
  },
} as const;

export type BrandConfig = typeof brand;

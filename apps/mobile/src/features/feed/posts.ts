import type { StyleTag } from './styleTags.ts';

export type EditorialKind = 'trend' | 'gallery' | 'inspiration' | 'garment_story' | 'spotlight' | 'collection';
export type PostKind = 'outfit' | EditorialKind;

export type Post = {
  id: string;
  creatorId: string;
  kind: PostKind;
  title: string;
  summary: string;
  styleTags: StyleTag[];
  publishedAt: string;
  /** Community reaction summary, when the post has one. */
  reaction?: string;
  /** Set by moderation; removed posts never rank and render as a placeholder. */
  moderationStatus?: 'visible' | 'removed';
  /** Photos of garments named in the post (GARMENT_ASSETS keys), used as samples of a creator's looks. */
  garmentAssetIds?: string[];
};

export const POST_KIND_LABELS: Record<PostKind, string> = {
  outfit: 'Outfit',
  trend: 'Trend',
  gallery: 'Gallery',
  inspiration: 'Style inspiration',
  garment_story: 'Garment story',
  spotlight: 'Maker spotlight',
  collection: 'Collection',
};

export const EDITORIAL_CREATOR_ID = 'creator-wearence';

// Demo content. Editorial copy is placeholder written for the product mission; it names no
// real people or businesses and should be replaced by the editorial team's own pieces.
export const posts: Post[] = [
  { id: 'ed-trend-chore-coat', creatorId: EDITORIAL_CREATOR_ID, kind: 'trend', title: 'Autumn 2026: the chore coat comes back', summary: 'Why canvas and moleskin work jackets are the layer of the season, and how to pick one that will last.', styleTags: ['workwear', 'layering', 'unisex'], publishedAt: '2026-09-29' },
  { id: 'ed-trend-soft-goth', creatorId: EDITORIAL_CREATOR_ID, kind: 'trend', title: 'Goth, softened', summary: 'Texture over black-on-black: velvet, washed leather and lace that age gracefully.', styleTags: ['goth', 'vintage'], publishedAt: '2026-09-26' },
  { id: 'ed-trend-quiet-colour', creatorId: EDITORIAL_CREATOR_ID, kind: 'trend', title: 'Quiet colour', summary: 'Earth tones and undyed fibres that look better the longer you wear them.', styleTags: ['minimalist', 'craft'], publishedAt: '2026-09-22' },
  { id: 'ed-trend-new-prep', creatorId: EDITORIAL_CREATOR_ID, kind: 'trend', title: 'Prep, rebuilt to last', summary: 'Oxford cloth, cable knits and loafers: the classics that reward a good repair.', styleTags: ['preppy', 'menswear', 'womenswear'], publishedAt: '2026-09-19' },
  { id: 'ed-gallery-sculptural', creatorId: EDITORIAL_CREATOR_ID, kind: 'gallery', title: 'Sculptural and secondhand', summary: 'Avant-garde silhouettes found, altered and worn for years.', styleTags: ['avant-garde', 'vintage', 'maximalist'], publishedAt: '2026-09-14' },
  { id: 'ed-gallery-boots', creatorId: EDITORIAL_CREATOR_ID, kind: 'gallery', title: 'Resoled, rewaxed, reworn', summary: 'Ten pairs of boots and the repairs that kept them going for a decade or more.', styleTags: ['workwear'], publishedAt: '2026-09-24' },
  { id: 'ed-gallery-streets', creatorId: EDITORIAL_CREATOR_ID, kind: 'gallery', title: 'Street style: first cold week', summary: 'Layered streetwear from the first cold mornings of the season.', styleTags: ['streetwear', 'layering'], publishedAt: '2026-09-30' },
  { id: 'ed-inspo-blazer', creatorId: EDITORIAL_CREATOR_ID, kind: 'inspiration', title: "Three ways to wear an inherited blazer", summary: 'Tailored, dressed down, and over knitwear: one heirloom, three outfits.', styleTags: ['vintage', 'tailored', 'menswear'], publishedAt: '2026-09-27' },
  { id: 'ed-inspo-modest', creatorId: EDITORIAL_CREATOR_ID, kind: 'inspiration', title: 'Modest layering for changeable weather', summary: 'Long lines and breathable fibres for days that start cold and end warm.', styleTags: ['modest', 'layering', 'womenswear'], publishedAt: '2026-09-23' },
  { id: 'ed-inspo-occasion', creatorId: EDITORIAL_CREATOR_ID, kind: 'inspiration', title: 'Occasion dressing you will wear again', summary: 'Weddings, services and celebrations: pieces chosen to rewear, not to rent once.', styleTags: ['formal', 'tailored'], publishedAt: '2026-09-18' },
  { id: 'ed-story-wool-coat', creatorId: EDITORIAL_CREATOR_ID, kind: 'garment_story', title: 'The life of a wool coat', summary: 'How a well-made coat is cared for, repaired and eventually passed on.', styleTags: ['tailored'], publishedAt: '2026-09-28', reaction: 'Worth keeping · 96' },
  { id: 'ed-story-selvedge', creatorId: EDITORIAL_CREATOR_ID, kind: 'garment_story', title: 'Why selvedge denim fades the way it does', summary: 'Rope dyeing, slubby yarn and the wear patterns that make a pair your own.', styleTags: ['denim', 'craft'], publishedAt: '2026-09-20' },
  { id: 'ed-spotlight-cobbler', creatorId: EDITORIAL_CREATOR_ID, kind: 'spotlight', title: 'Inside a neighbourhood cobbler', summary: 'What a resole involves, and how to tell when a shoe is worth saving.', styleTags: ['craft'], publishedAt: '2026-09-25' },
  { id: 'ed-spotlight-knitter', creatorId: EDITORIAL_CREATOR_ID, kind: 'spotlight', title: 'Small-batch knitwear, start to finish', summary: 'From fleece to finished sweater with an independent maker.', styleTags: ['craft', 'minimalist'], publishedAt: '2026-09-17' },
  { id: 'ed-collection-made-to-last', creatorId: EDITORIAL_CREATOR_ID, kind: 'collection', title: 'Made to last: the autumn edit', summary: 'Garments chosen for construction quality, repairability and years of use.', styleTags: ['craft', 'workwear', 'minimalist'], publishedAt: '2026-09-21' },
  { id: 'ed-collection-passed-down', creatorId: EDITORIAL_CREATOR_ID, kind: 'collection', title: 'Passed down', summary: 'Heirlooms carrying family, cultural and personal history.', styleTags: ['vintage'], publishedAt: '2026-09-16' },
  { id: 'ed-collection-athletic', creatorId: EDITORIAL_CREATOR_ID, kind: 'collection', title: 'Built to move', summary: 'Athletic pieces that hold up to training, washing and years of wear.', styleTags: ['athletic', 'streetwear'], publishedAt: '2026-09-15' },
  { id: 'look-maya-1', creatorId: 'creator-maya', kind: 'outfit', title: 'Vintage layers for a cool evening', summary: 'Thrifted wool blazer · repaired denim · leather loafers', styleTags: ['vintage', 'layering', 'denim'], publishedAt: '2026-09-30', reaction: 'Great reuse · 24', garmentAssetIds: ['denim-jeans'] },
  { id: 'look-andre-1', creatorId: 'creator-andre', kind: 'outfit', title: 'Workwear that gets better with age', summary: 'Canvas chore coat · heavyweight tee · selvedge denim', styleTags: ['workwear', 'denim', 'menswear'], publishedAt: '2026-09-29', reaction: 'Great fit · 18', garmentAssetIds: ['hemp-chore-jacket', 'denim-jeans'] },
];

export function findPost(id?: string) {
  return id ? posts.find((post) => post.id === id) : undefined;
}

export function postsByCreator(creatorId: string) {
  return posts.filter((post) => post.creatorId === creatorId);
}

export function editorialPosts() {
  return posts.filter((post) => post.creatorId === EDITORIAL_CREATOR_ID);
}

/** Newest first. ISO dates compare correctly as strings. */
export function byNewest(a: Post, b: Post) {
  return b.publishedAt.localeCompare(a.publishedAt);
}

export type VisualContentLicense = {
  name: string;
  sourceUrl: string;
  licenseTier: 'standard' | 'extended' | 'other';
  licensedBy: 'user_account' | 'organization' | 'other';
};

export type ContextualImage = {
  id: string;
  assetId: string;
  providerAssetId: string;
  alt: string;
  contexts: string[];
  /** Materials the photo shows (features/knowledge/graph.ts), so material pages can use it. */
  materialIds: string[];
  license: VisualContentLicense;
};

const adobeStandardLicense: VisualContentLicense = {
  name: 'Adobe Stock Standard License',
  sourceUrl: 'https://stock.adobe.com/license-terms',
  licenseTier: 'standard',
  licensedBy: 'user_account',
};

const fireflyLicense: VisualContentLicense = {
  name: 'Adobe Firefly generated image',
  sourceUrl: 'https://www.adobe.com/legal/licenses-terms/adobe-gen-ai-user-guidelines.html',
  licenseTier: 'other',
  licensedBy: 'user_account',
};

const asset = (id: string, alt: string, contexts: string[], materialIds: string[] = []): ContextualImage => ({
  id: `adobe-${id}`, providerAssetId: id, assetId: id, alt, contexts, materialIds, license: adobeStandardLicense,
});

/**
 * User-licensed Adobe Stock assets bundled with Wearence, plus Adobe Firefly material photos.
 * IDs are preserved from Adobe's downloaded filenames for provenance.
 */
export const contextualImages: ContextualImage[] = [
  asset('114650906', 'Close-up of smooth brown grained leather', ['materials', 'textile'], ['leather']),
  asset('184276085', 'Hair-on cowhide with brown and white patches', ['materials', 'textile'], ['leather', 'calf-hair']),
  asset('231104620', 'Folds of champagne silk satin', ['materials', 'textile'], ['silk']),
  asset('313382932', 'Natural undyed plain-weave linen', ['materials', 'textile'], ['linen']),
  asset('379720537', 'Chunky grey wool knit', ['materials', 'textile'], ['wool']),
  asset('384939942', 'Natural latex dripping from a tapped rubber tree into a cup', ['materials', 'sourcing']),
  asset('394620694', 'Blue denim twill', ['materials', 'textile'], ['denim']),
  asset('447348119', 'Tan suede with a soft brushed nap', ['materials', 'textile'], ['suede']),
  asset('456905390', 'Blue and white vertical stripes', ['materials', 'pattern']),
  asset('475083129', 'Cotton bolls resting on woven cotton cloth', ['materials', 'textile', 'sourcing'], ['cotton']),
  asset('501197689', 'Pink terry towelling with a looped pile', ['materials', 'textile']),
  asset('515516923', 'Cream shearling-style pile', ['materials', 'textile'], ['shearling']),
  asset('559539715', 'Raw wool and hand spindles of spun yarn in a basket', ['materials', 'sourcing', 'craft'], ['wool']),
  asset('649133318', 'Curly locks of raw sheep fleece', ['materials', 'sourcing'], ['wool']),
  asset('1008720034', 'Close-up of deep crimson velvet pile', ['materials', 'textile'], ['velvet']),
  asset('483738787', 'Folded woven fabrics in a row of colours', ['materials', 'textile']),
  // Before the acetate block, so the pellets are the Acetate page's backdrop.
  asset('334768428', 'White cellulose acetate pellets', ['materials', 'sourcing'], ['acetate']),
  // Generated with Adobe Firefly (assets/fabric/Firefly_*.png), not Adobe Stock.
  { id: 'firefly-acetate-block', providerAssetId: 'acetate-block', assetId: 'acetate-block', alt: 'A raw block of tortoiseshell acetate beside a sprig of green leaves', contexts: ['materials', 'sourcing'], materialIds: ['acetate'], license: fireflyLicense },
  { id: 'firefly-hemp-canvas', providerAssetId: 'hemp-canvas', assetId: 'hemp-canvas', alt: 'Close-up of undyed hemp canvas with a coarse, uneven weave', contexts: ['materials', 'textile'], materialIds: ['hemp'], license: fireflyLicense },
  { id: 'firefly-cashmere-knit', providerAssetId: 'cashmere-knit', assetId: 'cashmere-knit', alt: 'Close-up of heather grey cashmere knit with a soft, fuzzy halo', contexts: ['materials', 'textile'], materialIds: ['cashmere'], license: fireflyLicense },
  { id: 'firefly-polyester-fleece', providerAssetId: 'polyester-fleece', assetId: 'polyester-fleece', alt: 'Close-up of navy polyester fleece pile', contexts: ['materials', 'textile'], materialIds: ['polyester'], license: fireflyLicense },
  { id: 'firefly-nylon-ripstop', providerAssetId: 'nylon-ripstop', assetId: 'nylon-ripstop', alt: 'Close-up of burnt orange nylon ripstop with its raised square grid', contexts: ['materials', 'textile'], materialIds: ['nylon'], license: fireflyLicense },
  { id: 'firefly-viscose-drape', providerAssetId: 'viscose-drape', assetId: 'viscose-drape', alt: 'Folds of emerald green viscose with a soft lustre', contexts: ['materials', 'textile'], materialIds: ['viscose'], license: fireflyLicense },
  { id: 'firefly-titanium-bar', providerAssetId: 'titanium-bar', assetId: 'titanium-bar', alt: 'A polished bar of titanium beside a spool of fine titanium wire', contexts: ['materials', 'textile'], materialIds: ['frame-metal'], license: fireflyLicense },
  { id: 'firefly-modal-jersey', providerAssetId: 'modal-jersey', assetId: 'modal-jersey', alt: 'Rippled dusty rose modal jersey with a soft, silky surface', contexts: ['materials', 'textile'], materialIds: ['modal'], license: fireflyLicense },
  { id: 'firefly-lyocell-twill', providerAssetId: 'lyocell-twill', assetId: 'lyocell-twill', alt: 'Close-up of sky blue lyocell twill with a fine diagonal weave', contexts: ['materials', 'textile'], materialIds: ['lyocell'], license: fireflyLicense },
  { id: 'firefly-acrylic-cable-knit', providerAssetId: 'acrylic-cable-knit', assetId: 'acrylic-cable-knit', alt: 'Close-up of mustard yellow acrylic cable knit', contexts: ['materials', 'textile'], materialIds: ['acrylic'], license: fireflyLicense },
  { id: 'firefly-elastane-jersey', providerAssetId: 'elastane-jersey', assetId: 'elastane-jersey', alt: 'Black stretch jersey pulled taut, with a soft sheen', contexts: ['materials', 'textile'], materialIds: ['elastane'], license: fireflyLicense },
];

export function imagesForContext(context: string) {
  return contextualImages.filter((image) => image.contexts.includes(context));
}

/** Photos of one material, for its page and tile. */
export function imagesForMaterial(materialId: string) {
  return contextualImages.filter((image) => image.materialIds.includes(materialId));
}

/** A photo of a whole garment, shown beside a material's story. */
export type GarmentImage = {
  /** Key in GARMENT_ASSETS (assets.ts). */
  assetId: string;
  alt: string;
  /** The material page it illustrates; undefined until the library has a page for it. */
  materialId?: string;
  license: VisualContentLicense;
};

/** Garment photos generated with Adobe Firefly (originals in assets/fabric/Firefly_*.png). */
export const garmentImages: GarmentImage[] = [
  { assetId: 'silk-shirt', alt: 'A brown silk shirt laid flat on a tan background', materialId: 'silk', license: fireflyLicense },
  { assetId: 'wool-sweater', alt: 'A brown wool crew-neck sweater laid flat on a tan background', materialId: 'wool', license: fireflyLicense },
  { assetId: 'suede-jacket', alt: 'A purple suede jacket on a hanger against a tan wall', materialId: 'suede', license: fireflyLicense },
  { assetId: 'denim-jeans', alt: 'Faded blue denim jeans laid flat on a tan background', materialId: 'denim', license: fireflyLicense },
  { assetId: 'nylon-windbreaker', alt: 'A burnt orange nylon ripstop windbreaker with a hood, laid flat on a tan background', materialId: 'nylon', license: fireflyLicense },
  { assetId: 'linen-shirt', alt: 'A loose oatmeal linen shirt with soft wrinkles, laid flat on a tan background', materialId: 'linen', license: fireflyLicense },
  { assetId: 'hemp-chore-jacket', alt: 'An undyed hemp canvas chore jacket with patch pockets, laid flat on a tan background', materialId: 'hemp', license: fireflyLicense },
  { assetId: 'polyester-fleece', alt: 'A navy polyester fleece zip-up jacket, laid flat on a tan background', materialId: 'polyester', license: fireflyLicense },
  { assetId: 'titanium-glasses', alt: 'Thin gold titanium wire-frame glasses on a tan background', materialId: 'frame-metal', license: fireflyLicense },
  { assetId: 'acetate-glasses', alt: 'Tortoiseshell acetate glasses on a tan background', materialId: 'acetate', license: fireflyLicense },
  { assetId: 'cashmere-sweater', alt: 'A heather grey cashmere V-neck sweater, laid flat on a tan background', materialId: 'cashmere', license: fireflyLicense },
  { assetId: 'calf-hair-jacket', alt: 'A brown and white cow-pattern calf hair motorcycle jacket, laid flat on a tan background', materialId: 'calf-hair', license: fireflyLicense },
  { assetId: 'leather-moto-jacket', alt: 'An oxblood leather motorcycle jacket with silver zips, laid flat on a tan background', materialId: 'leather', license: fireflyLicense },
  { assetId: 'viscose-dress', alt: 'An emerald green viscose midi dress, laid flat on a tan background', materialId: 'viscose', license: fireflyLicense },
  { assetId: 'cotton-oxford-shirt', alt: 'A white cotton oxford button-down shirt, laid flat on a tan background', materialId: 'cotton', license: fireflyLicense },
  { assetId: 'modal-tshirt', alt: 'A dusty rose modal jersey T-shirt, laid flat on a tan background', materialId: 'modal', license: fireflyLicense },
  { assetId: 'lyocell-shirt-dress', alt: 'A sky blue lyocell button-front shirt dress, laid flat on a tan background', materialId: 'lyocell', license: fireflyLicense },
  { assetId: 'acrylic-cardigan', alt: 'A mustard yellow acrylic cable-knit cardigan, laid flat on a tan background', materialId: 'acrylic', license: fireflyLicense },
  { assetId: 'elastane-leggings', alt: 'Black elastane stretch leggings, laid flat on a tan background', materialId: 'elastane', license: fireflyLicense },
  { assetId: 'velvet-jacket', alt: 'A green velvet blazer on a hanger against a tan wall', materialId: 'velvet', license: fireflyLicense },
  { assetId: 'shearling-coat', alt: 'A light brown shearling coat on a hanger against a tan wall', materialId: 'shearling', license: fireflyLicense },
  // Replaced on the Leather page by the tan-background jacket; kept for other uses.
  { assetId: 'leather-jacket', alt: 'An oxblood leather motorcycle jacket on a wooden workbench', license: fireflyLicense },
];

/** The garment photo for a material's page, if there is one. */
export function garmentImageForMaterial(materialId: string) {
  return garmentImages.find((image) => image.materialId === materialId);
}

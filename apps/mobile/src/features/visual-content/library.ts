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

const asset = (id: string, alt: string, contexts: string[], materialIds: string[] = []): ContextualImage => ({
  id: `adobe-${id}`, providerAssetId: id, assetId: id, alt, contexts, materialIds, license: adobeStandardLicense,
});

/**
 * User-licensed Adobe Stock assets bundled with Wearence.
 * IDs are preserved from Adobe's downloaded filenames for provenance.
 */
export const contextualImages: ContextualImage[] = [
  asset('114650906', 'Close-up of smooth brown grained leather', ['materials', 'textile'], ['leather']),
  asset('184276085', 'Hair-on cowhide with brown and white patches', ['materials', 'textile'], ['leather']),
  asset('231104620', 'Folds of champagne silk satin', ['materials', 'textile'], ['silk']),
  asset('313382932', 'Natural undyed plain-weave linen', ['materials', 'textile'], ['linen']),
  asset('379720537', 'Chunky grey wool knit', ['materials', 'textile'], ['wool']),
  asset('384939942', 'Natural latex dripping from a tapped rubber tree into a cup', ['materials', 'sourcing']),
  asset('394620694', 'Blue denim twill', ['materials', 'textile'], ['denim']),
  asset('447348119', 'Tan suede with a soft brushed nap', ['materials', 'textile'], ['suede']),
  asset('456905390', 'Blue and white vertical stripes', ['materials', 'pattern']),
  asset('475083129', 'Cotton bolls resting on woven cotton cloth', ['materials', 'textile', 'sourcing'], ['cotton']),
  asset('501197689', 'Pink terry towelling with a looped pile', ['materials', 'textile']),
  asset('515516923', 'Cream shearling-style pile', ['materials', 'textile']),
  asset('559539715', 'Raw wool and hand spindles of spun yarn in a basket', ['materials', 'sourcing', 'craft'], ['wool']),
  asset('649133318', 'Curly locks of raw sheep fleece', ['materials', 'sourcing'], ['wool']),
];

export function imagesForContext(context: string) {
  return contextualImages.filter((image) => image.contexts.includes(context));
}

/** Photos of one material, for its page and tile. */
export function imagesForMaterial(materialId: string) {
  return contextualImages.filter((image) => image.materialIds.includes(materialId));
}

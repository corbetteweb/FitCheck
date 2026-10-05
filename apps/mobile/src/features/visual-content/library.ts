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
  license: VisualContentLicense;
};

const adobeStandardLicense: VisualContentLicense = {
  name: 'Adobe Stock Standard License',
  sourceUrl: 'https://stock.adobe.com/license-terms',
  licenseTier: 'standard',
  licensedBy: 'user_account',
};

const asset = (id: string, alt: string, contexts: string[]): ContextualImage => ({
  id: `adobe-${id}`, providerAssetId: id, assetId: id, alt, contexts, license: adobeStandardLicense,
});

/**
 * User-licensed Adobe Stock assets bundled with Wearence.
 * IDs are preserved from Adobe's downloaded filenames for provenance.
 */
export const contextualImages: ContextualImage[] = [
  asset('114650906', 'Close-up textile material study', ['materials', 'textile']),
  asset('184276085', 'Close-up textile material study', ['materials', 'textile']),
  asset('231104620', 'Close-up textile material study', ['materials', 'textile']),
  asset('313382932', 'Close-up textile material study', ['materials', 'textile']),
  asset('379720537', 'Close-up textile material study', ['materials', 'textile']),
  asset('384939942', 'Close-up textile material study', ['materials', 'textile']),
  asset('394620694', 'Close-up textile material study', ['materials', 'textile']),
  asset('447348119', 'Close-up textile material study', ['materials', 'textile']),
  asset('456905390', 'Close-up textile material study', ['materials', 'textile']),
  asset('475083129', 'Close-up textile material study', ['materials', 'textile']),
  asset('501197689', 'Close-up textile material study', ['materials', 'textile']),
  asset('515516923', 'Close-up textile material study', ['materials', 'textile']),
  asset('559539715', 'Close-up textile material study', ['materials', 'textile']),
  asset('649133318', 'Close-up textile material study', ['materials', 'textile']),
];

export function imagesForContext(context: string) {
  return contextualImages.filter((image) => image.contexts.includes(context));
}

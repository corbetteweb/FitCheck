import type { ImageSourcePropType } from 'react-native';

export type VisualContentLicense = {
  name: string;
  sourceUrl: string;
  licenseTier: 'standard' | 'extended' | 'other';
  licensedBy: 'user_account' | 'organization' | 'other';
};

export type ContextualImage = {
  id: string;
  source: ImageSourcePropType;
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

const asset = (id: string, source: ImageSourcePropType, alt: string, contexts: string[]): ContextualImage => ({
  id: `adobe-${id}`, providerAssetId: id, source, alt, contexts, license: adobeStandardLicense,
});

/**
 * User-licensed Adobe Stock assets bundled with Wearence.
 * IDs are preserved from Adobe's downloaded filenames for provenance.
 */
export const contextualImages: ContextualImage[] = [
  asset('114650906', require('../../../assets/fabric/AdobeStock_114650906.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('184276085', require('../../../assets/fabric/AdobeStock_184276085.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('231104620', require('../../../assets/fabric/AdobeStock_231104620.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('313382932', require('../../../assets/fabric/AdobeStock_313382932.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('379720537', require('../../../assets/fabric/AdobeStock_379720537.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('384939942', require('../../../assets/fabric/AdobeStock_384939942.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('394620694', require('../../../assets/fabric/AdobeStock_394620694.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('447348119', require('../../../assets/fabric/AdobeStock_447348119.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('456905390', require('../../../assets/fabric/AdobeStock_456905390.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('475083129', require('../../../assets/fabric/AdobeStock_475083129.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('501197689', require('../../../assets/fabric/AdobeStock_501197689.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('515516923', require('../../../assets/fabric/AdobeStock_515516923.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('559539715', require('../../../assets/fabric/AdobeStock_559539715.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
  asset('649133318', require('../../../assets/fabric/AdobeStock_649133318.jpeg'), 'Close-up textile material study', ['materials', 'textile']),
];

export function imagesForContext(context: string) {
  return contextualImages.filter((image) => image.contexts.includes(context));
}

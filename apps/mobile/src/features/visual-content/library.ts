export type VisualContentLicense = {
  name: string;
  sourceUrl: string;
  author?: string;
  attribution?: string;
  verifiedAt?: string;
  licenseTier?: 'standard' | 'extended' | 'other';
  licensedBy?: 'user_account' | 'organization' | 'other';
};

export type ContextualImage = {
  id: string;
  uri: string;
  alt: string;
  /** Images may illustrate a material, culture, care step, product or editorial story. */
  contexts: string[];
  license: VisualContentLicense;
  providerAssetId?: string;
  focalPoint?: { x: number; y: number };
  backgroundTreatment?: 'none' | 'warm_earth';
};

const adobeStandardLicense: VisualContentLicense = {
  name: 'Adobe Stock Standard License',
  sourceUrl: 'https://stock.adobe.com/license-terms',
  licenseTier: 'standard',
  licensedBy: 'user_account',
};

/**
 * Provenance records for the Adobe Stock assets supplied by the product owner.
 * The binary files remain private product assets; these records are safe to keep in source.
 * providerAssetId should be populated from the downloaded Adobe Stock filename when the
 * corresponding binary is added to the application asset bundle.
 */
export const contextualImages: ContextualImage[] = [
  { id: 'material-terry-cloth', uri: 'asset://materials/terry-cloth', alt: 'Close-up of looped terry cloth fabric', contexts: ['materials', 'fabric-construction', 'terry'], license: adobeStandardLicense },
  { id: 'material-natural-rubber', uri: 'asset://materials/natural-rubber', alt: 'Natural latex being collected from a tapped rubber tree', contexts: ['materials', 'natural-rubber', 'latex', 'raw-material'], license: adobeStandardLicense },
  { id: 'material-wool-fleece', uri: 'asset://materials/wool-fleece', alt: 'Close-up of pale wool fleece fibers', contexts: ['materials', 'wool', 'animal-fiber', 'raw-material'], license: adobeStandardLicense },
  { id: 'material-animal-fiber-curls', uri: 'asset://materials/animal-fiber-curls', alt: 'Close-up of long naturally curled animal fibers', contexts: ['materials', 'animal-fiber', 'fiber-texture'], license: adobeStandardLicense },
  { id: 'material-wool-spinning', uri: 'asset://materials/wool-spinning', alt: 'Natural fibers and yarn wound onto traditional spindles', contexts: ['materials', 'wool', 'yarn', 'spinning', 'craft'], license: adobeStandardLicense },
  { id: 'material-wool-yarn', uri: 'asset://materials/wool-yarn', alt: 'Macro view of thick pale wool yarn', contexts: ['materials', 'wool', 'yarn', 'fabric-construction'], license: adobeStandardLicense },
  { id: 'material-plain-weave', uri: 'asset://materials/plain-weave', alt: 'Close-up of an undyed plain-woven textile', contexts: ['materials', 'fabric-construction', 'plain-weave'], license: adobeStandardLicense },
  { id: 'material-satin', uri: 'asset://materials/satin', alt: 'Soft folds of lustrous satin fabric', contexts: ['materials', 'fabric-construction', 'satin'], license: adobeStandardLicense },
  { id: 'material-hide', uri: 'asset://materials/hide', alt: 'Close-up of a brown and white hair-on hide surface', contexts: ['materials', 'leather', 'hide', 'animal-material'], license: adobeStandardLicense },
  { id: 'material-rust-textile', uri: 'asset://materials/rust-textile', alt: 'Close-up of a rust-colored woven textile', contexts: ['materials', 'fabric-construction', 'woven-textile'], license: adobeStandardLicense },
  { id: 'material-leather', uri: 'asset://materials/leather', alt: 'Close-up of brown pebbled leather grain', contexts: ['materials', 'leather', 'animal-material'], license: adobeStandardLicense },
  { id: 'material-denim', uri: 'asset://materials/denim', alt: 'Macro view of blue denim twill weave', contexts: ['materials', 'cotton', 'denim', 'twill', 'fabric-construction'], license: adobeStandardLicense },
  { id: 'material-cotton', uri: 'asset://materials/cotton', alt: 'Cotton bolls resting on a pale woven textile', contexts: ['materials', 'cotton', 'plant-fiber', 'raw-material'], license: adobeStandardLicense },
];

export function imagesForContext(context: string) {
  return contextualImages.filter((image) => image.contexts.includes(context));
}

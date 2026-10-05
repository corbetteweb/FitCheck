export type VisualContentLicense = {
  name: string;
  sourceUrl: string;
  author?: string;
  attribution?: string;
  verifiedAt?: string;
};

export type ContextualImage = {
  id: string;
  uri: string;
  alt: string;
  /** Images may illustrate a material, culture, care step, product or editorial story. */
  contexts: string[];
  license: VisualContentLicense;
  focalPoint?: { x: number; y: number };
  backgroundTreatment?: 'none' | 'warm_earth';
};

/**
 * Curated imagery only enters this collection after its reuse rights and source have been
 * recorded. Empty initially: product UI must never silently substitute unlicensed web images.
 */
export const contextualImages: ContextualImage[] = [];

export function imagesForContext(context: string) {
  return contextualImages.filter((image) => image.contexts.includes(context));
}

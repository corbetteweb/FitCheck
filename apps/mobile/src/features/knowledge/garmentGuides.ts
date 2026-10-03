import { findBrand } from '@/features/catalog/catalog';
import type { GarmentDraft } from '@/features/fitcheck/FitCheckContext';

import { type Guide, guides, guidesForGarment } from './graph';

/** Guides for a tagged garment, including its catalog brand's specialty (e.g. eyewear). */
export function guidesForTaggedGarment(garment: GarmentDraft): Guide[] {
  return guidesForGarment({ category: garment.category, material: garment.material, brandSpecialties: findBrand(garment.brandId)?.specialties });
}

/**
 * A care tip for Home: the most specific guide for something the member has published, or
 * a rotating general guide when they have not tagged materials yet.
 */
export function careTipFor(garments: GarmentDraft[], now = new Date()): { guide: Guide; context?: string } {
  for (const garment of garments) {
    if (!garment.material && !garment.brandId) continue;
    const [guide] = guidesForTaggedGarment(garment);
    if (guide) return { guide, context: `For your ${(garment.productName || garment.category).toLowerCase()}` };
  }
  const day = Math.floor(now.getTime() / 86_400_000);
  return { guide: guides[day % guides.length] };
}

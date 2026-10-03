import { brands, makers, products, retailers, storeLocations } from './data.ts';
import type { CatalogSearchKind, CatalogSearchResult } from './types.ts';

export function findBrand(id?: string) {
  return id ? brands.find((item) => item.id === id) || makers.find((item) => item.id === id) : undefined;
}

export function findRetailer(id?: string) {
  return id ? retailers.find((item) => item.id === id) : undefined;
}

export function findMaker(id?: string) {
  return id ? makers.find((item) => item.id === id) : undefined;
}

export function findStoreLocation(id?: string) {
  return id ? storeLocations.find((item) => item.id === id) : undefined;
}

export function findProduct(id?: string) {
  return id ? products.find((item) => item.id === id) : undefined;
}

export function findCatalogEntity(kind: CatalogSearchKind, id: string): CatalogSearchResult | undefined {
  if (kind === 'brand') return findBrand(id);
  if (kind === 'retailer') return findRetailer(id);
  if (kind === 'location') return findStoreLocation(id);
  return findProduct(id);
}

export function storeLocationsForRetailer(retailerId?: string) {
  return retailerId ? storeLocations.filter((location) => location.retailerId === retailerId) : storeLocations;
}

export function productsForGarment(brandId?: string, category?: string) {
  return products.filter((product) => (!brandId || product.brandId === brandId) && (!category || product.category === category));
}

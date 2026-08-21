export type CatalogEntityStatus = 'unverified' | 'verified' | 'merged' | 'inactive';

export type Brand = {
  id: string;
  name: string;
  slug: string;
  aliases: string[];
  status: CatalogEntityStatus;
};

export type Maker = Brand;

export type Retailer = {
  id: string;
  name: string;
  slug: string;
  aliases: string[];
  status: CatalogEntityStatus;
};

export type StoreLocation = {
  id: string;
  retailerId?: string;
  name: string;
  type: 'physical' | 'online' | 'popup' | 'thrift_market' | 'other';
  city?: string;
  region?: string;
  countryCode?: string;
  aliases: string[];
  status: CatalogEntityStatus;
};

export type Product = {
  id: string;
  name: string;
  aliases: string[];
  brandId?: string;
  makerId?: string;
  category?: string;
  status: CatalogEntityStatus;
};

export const brands: Brand[] = [
  { id: 'brand-allsaints', name: 'AllSaints', slug: 'allsaints', aliases: ['All Saints'], status: 'verified' },
  { id: 'brand-nike', name: 'Nike', slug: 'nike', aliases: [], status: 'verified' },
  { id: 'brand-adidas', name: 'adidas', slug: 'adidas', aliases: ['Adidas'], status: 'verified' },
  { id: 'brand-levis', name: "Levi's", slug: 'levis', aliases: ['Levis', 'Levi Strauss'], status: 'verified' },
  { id: 'brand-zara', name: 'Zara', slug: 'zara', aliases: [], status: 'verified' },
];

export const makers: Maker[] = [
  { id: 'maker-independent', name: 'Independent / handmade', slug: 'independent-handmade', aliases: ['Handmade', 'Independent maker'], status: 'verified' },
];

export const retailers: Retailer[] = [
  { id: 'retailer-nordstrom', name: 'Nordstrom', slug: 'nordstrom', aliases: [], status: 'verified' },
  { id: 'retailer-macys', name: "Macy's", slug: 'macys', aliases: ['Macys'], status: 'verified' },
  { id: 'retailer-target', name: 'Target', slug: 'target', aliases: [], status: 'verified' },
  { id: 'retailer-thredup', name: 'ThredUp', slug: 'thredup', aliases: ['thredUP'], status: 'verified' },
  { id: 'retailer-poshmark', name: 'Poshmark', slug: 'poshmark', aliases: [], status: 'verified' },
];

export const storeLocations: StoreLocation[] = [
  { id: 'store-nordstrom-online', retailerId: 'retailer-nordstrom', name: 'Nordstrom.com', type: 'online', countryCode: 'US', aliases: ['Nordstrom online'], status: 'verified' },
  { id: 'store-macys-online', retailerId: 'retailer-macys', name: 'Macys.com', type: 'online', countryCode: 'US', aliases: ["Macy's online"], status: 'verified' },
  { id: 'store-target-online', retailerId: 'retailer-target', name: 'Target.com', type: 'online', countryCode: 'US', aliases: ['Target online'], status: 'verified' },
  { id: 'store-thredup-online', retailerId: 'retailer-thredup', name: 'ThredUp', type: 'online', countryCode: 'US', aliases: ['thredUP online'], status: 'verified' },
  { id: 'store-poshmark-online', retailerId: 'retailer-poshmark', name: 'Poshmark', type: 'online', countryCode: 'US', aliases: ['Poshmark marketplace'], status: 'verified' },
];

export const products: Product[] = [
  { id: 'product-levis-501', name: "501 Original Fit Jeans", aliases: ['501 jeans', "Levi's 501"], brandId: 'brand-levis', category: 'Bottom', status: 'verified' },
  { id: 'product-nike-af1', name: 'Air Force 1', aliases: ['AF1', 'Air Force One'], brandId: 'brand-nike', category: 'Shoes', status: 'verified' },
  { id: 'product-adidas-samba', name: 'Samba OG', aliases: ['Samba'], brandId: 'brand-adidas', category: 'Shoes', status: 'verified' },
];

function normalize(value: string) {
  return value.trim().toLocaleLowerCase();
}

export function searchCatalog<T extends { name: string; aliases?: string[] }>(items: T[], query: string, limit = 5): T[] {
  const needle = normalize(query);
  if (!needle) return [];

  return items
    .filter((item) => [item.name, ...(item.aliases || [])].some((value) => normalize(value).includes(needle)))
    .sort((a, b) => {
      const aStarts = normalize(a.name).startsWith(needle) ? 0 : 1;
      const bStarts = normalize(b.name).startsWith(needle) ? 0 : 1;
      return aStarts - bStarts || a.name.localeCompare(b.name);
    })
    .slice(0, limit);
}

export function findBrand(id?: string) {
  return id ? brands.find((brand) => brand.id === id) : undefined;
}

export function findRetailer(id?: string) {
  return id ? retailers.find((retailer) => retailer.id === id) : undefined;
}

export function findMaker(id?: string) {
  return id ? makers.find((maker) => maker.id === id) : undefined;
}

export function findStoreLocation(id?: string) {
  return id ? storeLocations.find((location) => location.id === id) : undefined;
}

export function findProduct(id?: string) {
  return id ? products.find((product) => product.id === id) : undefined;
}

export function storeLocationsForRetailer(retailerId?: string) {
  return retailerId ? storeLocations.filter((location) => location.retailerId === retailerId) : storeLocations;
}

export function productsForGarment(brandId?: string, category?: string) {
  return products.filter((product) => (!brandId || product.brandId === brandId) && (!category || product.category === category));
}

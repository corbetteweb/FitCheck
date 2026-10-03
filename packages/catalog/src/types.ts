export type CatalogEntityStatus = 'unverified' | 'verified' | 'merged' | 'inactive';

/** Garment categories used by the creation flow; brands list the ones they are known for. */
export type GarmentCategory = 'Top' | 'Bottom' | 'Dress' | 'Shoes' | 'Outerwear' | 'Accessory';

/** Finer-grained specialties that make long-tail brands searchable by what they make. */
export type BrandSpecialty = 'apparel' | 'eyewear' | 'footwear' | 'accessories' | 'leather' | 'denim' | 'outerwear' | 'activewear';

export type Brand = {
  id: string;
  name: string;
  slug: string;
  aliases: string[];
  categories: GarmentCategory[];
  specialties: BrandSpecialty[];
  status: CatalogEntityStatus;
};

export type Maker = Brand;

export type RetailerType = 'department_store' | 'boutique' | 'optical' | 'brand_store' | 'online' | 'resale' | 'mass_market';

export type Retailer = {
  id: string;
  name: string;
  slug: string;
  aliases: string[];
  types: RetailerType[];
  /** Brands this retailer is known to carry; used to rank brand suggestions once a store is chosen. */
  brandIds: string[];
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
  category?: GarmentCategory;
  status: CatalogEntityStatus;
};

export type CatalogSearchKind = 'brand' | 'retailer' | 'location' | 'product';

export type CatalogSearchParams = {
  kind: CatalogSearchKind;
  query: string;
  retailerId?: string;
  brandId?: string;
  category?: string;
  limit?: number;
};

export type CatalogSearchResult = Brand | Retailer | StoreLocation | Product;

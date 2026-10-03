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

export type FiberFamily = 'natural' | 'regenerated' | 'synthetic';
export type FiberSource = 'plant' | 'animal' | 'cellulose' | 'petrochemical' | 'other';

export type CareGuidance = {
  wash?: string;
  drying?: string;
  ironing?: string;
  storage?: string;
  stain?: string;
  repair?: string;
  longevity?: string;
  environmental?: string;
};

export type MaterialSource = {
  label: string;
  url: string;
  authority: 'regulator' | 'standards' | 'university' | 'industry_authority' | 'manufacturer';
};

export type MaterialFiber = {
  id: string;
  name: string;
  aliases: string[];
  family: FiberFamily;
  source: FiberSource;
  subtypeOf?: string;
  properties: {
    absorbency?: string;
    elasticity?: string;
    wrinkleResistance?: string;
    heatSensitivity?: string;
    abrasionSensitivity?: string;
    pillingTendency?: string;
    odorCharacteristics?: string;
  };
  guidance: CareGuidance;
  sources: MaterialSource[];
};

export type FabricConstruction = {
  id: string;
  name: string;
  aliases: string[];
  description: string;
  /** A construction is not a fiber identity: e.g. satin can be silk, polyester, or another fiber. */
  fiberIndependent: boolean;
};

export type ManufacturerCareLabel = {
  wash?: string;
  temperature?: string;
  cycle?: string;
  bleach?: string;
  tumbleDry?: string;
  naturalDrying?: string;
  iron?: string;
  professionalCleaning?: string;
  warnings?: string[];
  evidenceImageRef?: string;
  sourceAuthority?: string;
};

export type GarmentMaterialComposition = {
  materialId: string;
  percentage?: number;
};

export type GarmentMaterialsProfile = {
  composition: GarmentMaterialComposition[];
  constructionId?: string;
  manufacturerCare?: ManufacturerCareLabel;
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

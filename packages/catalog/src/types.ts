export type CatalogEntityStatus = 'unverified' | 'verified' | 'merged' | 'inactive';

export type CatalogProvenance = {
  source: string;
  sourceUrl?: string;
  verifiedAt?: string;
};

export type GarmentCategory = 'Top' | 'Bottom' | 'Dress' | 'Shoes' | 'Outerwear' | 'Accessory';
export type BrandSpecialty = 'apparel' | 'eyewear' | 'footwear' | 'accessories' | 'leather' | 'denim' | 'outerwear' | 'activewear';

export type Brand = {
  id: string;
  name: string;
  slug: string;
  aliases: string[];
  categories: GarmentCategory[];
  specialties: BrandSpecialty[];
  status: CatalogEntityStatus;
  website?: string;
  imageRef?: string;
  provenance?: CatalogProvenance[];
  mergedIntoId?: string;
};

export type Maker = Brand;

export type RetailerType = 'department_store' | 'boutique' | 'optical' | 'brand_store' | 'online' | 'resale' | 'mass_market';

export type Retailer = {
  id: string;
  name: string;
  slug: string;
  aliases: string[];
  types: RetailerType[];
  brandIds: string[];
  status: CatalogEntityStatus;
  website?: string;
  imageRef?: string;
  provenance?: CatalogProvenance[];
  mergedIntoId?: string;
};

export type StoreLocation = {
  id: string;
  retailerId?: string;
  name: string;
  type: 'physical' | 'online' | 'popup' | 'thrift_market' | 'other';
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  region?: string;
  postalCode?: string;
  countryCode?: string;
  latitude?: number;
  longitude?: number;
  canonicalUrl?: string;
  domain?: string;
  aliases: string[];
  status: CatalogEntityStatus;
  provenance?: CatalogProvenance[];
  mergedIntoId?: string;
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

export type CustomCatalogReference = {
  kind: 'brand' | 'maker' | 'retailer' | 'location' | 'product';
  displayName: string;
  submittedForReview: boolean;
};

export type GarmentCommerceReferences = {
  brandId?: string;
  makerId?: string;
  purchasedFromRetailerId?: string;
  purchasedFromLocationId?: string;
  productId?: string;
  custom?: CustomCatalogReference[];
};

export type FiberFamily = 'natural' | 'regenerated' | 'synthetic';
export type FiberSource = 'plant' | 'animal' | 'cellulose' | 'petrochemical' | 'other';

export type CareGuidance = { wash?: string; drying?: string; ironing?: string; storage?: string; stain?: string; repair?: string; longevity?: string; environmental?: string; };
export type MaterialSource = { label: string; url: string; authority: 'regulator' | 'standards' | 'university' | 'industry_authority' | 'manufacturer'; };
export type MaterialClaimKind = 'organic' | 'recycled' | 'responsibly_sourced' | 'lower_carbon';
export type MaterialClaim = {
  kind: MaterialClaimKind;
  label: string;
  /** Sustainability claims belong to a product/supply chain, not to the fibre family itself. */
  evidence: 'certification' | 'manufacturer_documentation' | 'lca' | 'other';
  source: MaterialSource;
};
export type MaterialFiber = { id: string; name: string; aliases: string[]; family: FiberFamily; source: FiberSource; subtypeOf?: string; properties: { absorbency?: string; elasticity?: string; wrinkleResistance?: string; heatSensitivity?: string; abrasionSensitivity?: string; pillingTendency?: string; odorCharacteristics?: string; }; guidance: CareGuidance; sources: MaterialSource[]; };
export type GarmentMaterialClaim = MaterialClaim & { materialId?: string; };
export type FabricConstruction = { id: string; name: string; aliases: string[]; description: string; fiberIndependent: boolean; };
export type ManufacturerCareLabel = { wash?: string; temperature?: string; cycle?: string; bleach?: string; tumbleDry?: string; naturalDrying?: string; iron?: string; professionalCleaning?: string; warnings?: string[]; evidenceImageRef?: string; sourceAuthority?: string; };
export type GarmentMaterialComposition = { materialId: string; percentage?: number; };
export type GarmentMaterialsProfile = {
  /** Multiple fibres and percentages mirror garment fibre-content labels. */
  composition: GarmentMaterialComposition[];
  constructionId?: string;
  manufacturerCare?: ManufacturerCareLabel;
  /** Organic/recycled/lower-carbon claims require their own evidence and provenance. */
  claims?: GarmentMaterialClaim[];
};

export type CatalogSearchKind = 'brand' | 'retailer' | 'location' | 'product';
export type CatalogSearchParams = { kind: CatalogSearchKind; query: string; retailerId?: string; brandId?: string; category?: string; limit?: number; };
export type CatalogSearchResult = Brand | Retailer | StoreLocation | Product;

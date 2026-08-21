import brandConfig from '../../brand.config.json';

/**
 * Runtime view of the shared public product identity. The JSON source is also
 * consumed by Expo's Node-side app config so native metadata and UI copy stay
 * in sync without coupling Expo config loading to TypeScript application code.
 */
export const brand = brandConfig;

export type BrandConfig = typeof brand;

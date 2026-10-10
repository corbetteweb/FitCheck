import { PixelRatio, useWindowDimensions, type ImageSourcePropType } from 'react-native';

/** The bundled files for the licensed images in library.ts, by Adobe asset ID. */
export const FABRIC_ASSETS: Record<string, ImageSourcePropType> = {
  '114650906': require('../../../assets/fabric/optimized/AdobeStock_114650906-mobile.webp'),
  '184276085': require('../../../assets/fabric/optimized/AdobeStock_184276085-mobile.webp'),
  '231104620': require('../../../assets/fabric/optimized/AdobeStock_231104620-mobile.webp'),
  '313382932': require('../../../assets/fabric/optimized/AdobeStock_313382932-mobile.webp'),
  '379720537': require('../../../assets/fabric/optimized/AdobeStock_379720537-mobile.webp'),
  '384939942': require('../../../assets/fabric/optimized/AdobeStock_384939942-mobile.webp'),
  '394620694': require('../../../assets/fabric/optimized/AdobeStock_394620694-mobile.webp'),
  '447348119': require('../../../assets/fabric/optimized/AdobeStock_447348119-mobile.webp'),
  '456905390': require('../../../assets/fabric/optimized/AdobeStock_456905390-mobile.webp'),
  '475083129': require('../../../assets/fabric/optimized/AdobeStock_475083129-mobile.webp'),
  '501197689': require('../../../assets/fabric/optimized/AdobeStock_501197689-mobile.webp'),
  '515516923': require('../../../assets/fabric/optimized/AdobeStock_515516923-mobile.webp'),
  '559539715': require('../../../assets/fabric/optimized/AdobeStock_559539715-mobile.webp'),
  '649133318': require('../../../assets/fabric/optimized/AdobeStock_649133318-mobile.webp'),
};

/** Select bundled assets by physical display width; thumbnails use the small variant. */
export const FABRIC_TABLET_ASSETS: Record<string, ImageSourcePropType> = {
  '114650906': require('../../../assets/fabric/optimized/AdobeStock_114650906-tablet.webp'),
  '184276085': require('../../../assets/fabric/optimized/AdobeStock_184276085-tablet.webp'),
  '231104620': require('../../../assets/fabric/optimized/AdobeStock_231104620-tablet.webp'),
  '313382932': require('../../../assets/fabric/optimized/AdobeStock_313382932-tablet.webp'),
  '379720537': require('../../../assets/fabric/optimized/AdobeStock_379720537-tablet.webp'),
  '384939942': require('../../../assets/fabric/optimized/AdobeStock_384939942-tablet.webp'),
  '394620694': require('../../../assets/fabric/optimized/AdobeStock_394620694-tablet.webp'),
  '447348119': require('../../../assets/fabric/optimized/AdobeStock_447348119-tablet.webp'),
  '456905390': require('../../../assets/fabric/optimized/AdobeStock_456905390-tablet.webp'),
  '475083129': require('../../../assets/fabric/optimized/AdobeStock_475083129-tablet.webp'),
  '501197689': require('../../../assets/fabric/optimized/AdobeStock_501197689-tablet.webp'),
  '515516923': require('../../../assets/fabric/optimized/AdobeStock_515516923-tablet.webp'),
  '559539715': require('../../../assets/fabric/optimized/AdobeStock_559539715-tablet.webp'),
  '649133318': require('../../../assets/fabric/optimized/AdobeStock_649133318-tablet.webp'),
};
export const FABRIC_LARGE_ASSETS: Record<string, ImageSourcePropType> = {
  '114650906': require('../../../assets/fabric/optimized/AdobeStock_114650906-large.webp'),
  '184276085': require('../../../assets/fabric/optimized/AdobeStock_184276085-large.webp'),
  '231104620': require('../../../assets/fabric/optimized/AdobeStock_231104620-large.webp'),
  '313382932': require('../../../assets/fabric/optimized/AdobeStock_313382932-large.webp'),
  '379720537': require('../../../assets/fabric/optimized/AdobeStock_379720537-large.webp'),
  '384939942': require('../../../assets/fabric/optimized/AdobeStock_384939942-large.webp'),
  '394620694': require('../../../assets/fabric/optimized/AdobeStock_394620694-large.webp'),
  '447348119': require('../../../assets/fabric/optimized/AdobeStock_447348119-large.webp'),
  '456905390': require('../../../assets/fabric/optimized/AdobeStock_456905390-large.webp'),
  '475083129': require('../../../assets/fabric/optimized/AdobeStock_475083129-large.webp'),
  '501197689': require('../../../assets/fabric/optimized/AdobeStock_501197689-large.webp'),
  '515516923': require('../../../assets/fabric/optimized/AdobeStock_515516923-large.webp'),
  '559539715': require('../../../assets/fabric/optimized/AdobeStock_559539715-large.webp'),
  '649133318': require('../../../assets/fabric/optimized/AdobeStock_649133318-large.webp'),
};
export function useFabricAssets() {
  const { width } = useWindowDimensions();
  const pixels = width * PixelRatio.get();
  return pixels >= 1200 ? FABRIC_LARGE_ASSETS : pixels >= 640 ? FABRIC_TABLET_ASSETS : FABRIC_ASSETS;
}

/** The bundled files for the garment photos in library.ts (garmentImages), by asset ID. */
export const GARMENT_ASSETS: Record<string, ImageSourcePropType> = {
  'silk-shirt': require('../../../assets/fabric/optimized/garment-silk-shirt-mobile.webp'),
  'wool-sweater': require('../../../assets/fabric/optimized/garment-wool-sweater-mobile.webp'),
  'suede-jacket': require('../../../assets/fabric/optimized/garment-suede-jacket-mobile.webp'),
  'leather-jacket': require('../../../assets/fabric/optimized/garment-leather-jacket-mobile.webp'),
  'denim-jeans': require('../../../assets/fabric/optimized/garment-denim-jeans-mobile.webp'),
  'velvet-jacket': require('../../../assets/fabric/optimized/garment-velvet-jacket-mobile.webp'),
  'shearling-coat': require('../../../assets/fabric/optimized/garment-shearling-coat-mobile.webp'),
};
export const GARMENT_TABLET_ASSETS: Record<string, ImageSourcePropType> = {
  'silk-shirt': require('../../../assets/fabric/optimized/garment-silk-shirt-tablet.webp'),
  'wool-sweater': require('../../../assets/fabric/optimized/garment-wool-sweater-tablet.webp'),
  'suede-jacket': require('../../../assets/fabric/optimized/garment-suede-jacket-tablet.webp'),
  'leather-jacket': require('../../../assets/fabric/optimized/garment-leather-jacket-tablet.webp'),
  'denim-jeans': require('../../../assets/fabric/optimized/garment-denim-jeans-tablet.webp'),
  'velvet-jacket': require('../../../assets/fabric/optimized/garment-velvet-jacket-tablet.webp'),
  'shearling-coat': require('../../../assets/fabric/optimized/garment-shearling-coat-tablet.webp'),
};
export function useGarmentAssets() {
  const { width } = useWindowDimensions();
  return width * PixelRatio.get() >= 640 ? GARMENT_TABLET_ASSETS : GARMENT_ASSETS;
}

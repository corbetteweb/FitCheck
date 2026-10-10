import { PixelRatio, useWindowDimensions, type ImageSourcePropType } from 'react-native';

/** The bundled files for the images in library.ts (contextualImages), by asset ID. */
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
  '1008720034': require('../../../assets/fabric/optimized/AdobeStock_1008720034-mobile.webp'),
  '483738787': require('../../../assets/fabric/optimized/AdobeStock_483738787-mobile.webp'),
  'acetate-block': require('../../../assets/fabric/optimized/material-acetate-block-mobile.webp'),
  'hemp-canvas': require('../../../assets/fabric/optimized/material-hemp-canvas-mobile.webp'),
  'cashmere-knit': require('../../../assets/fabric/optimized/material-cashmere-knit-mobile.webp'),
  'polyester-fleece': require('../../../assets/fabric/optimized/material-polyester-fleece-mobile.webp'),
  'nylon-ripstop': require('../../../assets/fabric/optimized/material-nylon-ripstop-mobile.webp'),
  'viscose-drape': require('../../../assets/fabric/optimized/material-viscose-drape-mobile.webp'),
  'titanium-bar': require('../../../assets/fabric/optimized/material-titanium-bar-mobile.webp'),
  '334768428': require('../../../assets/fabric/optimized/AdobeStock_334768428-mobile.webp'),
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
  '1008720034': require('../../../assets/fabric/optimized/AdobeStock_1008720034-tablet.webp'),
  '483738787': require('../../../assets/fabric/optimized/AdobeStock_483738787-tablet.webp'),
  'acetate-block': require('../../../assets/fabric/optimized/material-acetate-block-tablet.webp'),
  'hemp-canvas': require('../../../assets/fabric/optimized/material-hemp-canvas-tablet.webp'),
  'cashmere-knit': require('../../../assets/fabric/optimized/material-cashmere-knit-tablet.webp'),
  'polyester-fleece': require('../../../assets/fabric/optimized/material-polyester-fleece-tablet.webp'),
  'nylon-ripstop': require('../../../assets/fabric/optimized/material-nylon-ripstop-tablet.webp'),
  'viscose-drape': require('../../../assets/fabric/optimized/material-viscose-drape-tablet.webp'),
  'titanium-bar': require('../../../assets/fabric/optimized/material-titanium-bar-tablet.webp'),
  '334768428': require('../../../assets/fabric/optimized/AdobeStock_334768428-tablet.webp'),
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
  '1008720034': require('../../../assets/fabric/optimized/AdobeStock_1008720034-large.webp'),
  '483738787': require('../../../assets/fabric/optimized/AdobeStock_483738787-large.webp'),
  'acetate-block': require('../../../assets/fabric/optimized/material-acetate-block-large.webp'),
  'hemp-canvas': require('../../../assets/fabric/optimized/material-hemp-canvas-large.webp'),
  'cashmere-knit': require('../../../assets/fabric/optimized/material-cashmere-knit-large.webp'),
  'polyester-fleece': require('../../../assets/fabric/optimized/material-polyester-fleece-large.webp'),
  'nylon-ripstop': require('../../../assets/fabric/optimized/material-nylon-ripstop-large.webp'),
  'viscose-drape': require('../../../assets/fabric/optimized/material-viscose-drape-large.webp'),
  'titanium-bar': require('../../../assets/fabric/optimized/material-titanium-bar-large.webp'),
  '334768428': require('../../../assets/fabric/optimized/AdobeStock_334768428-large.webp'),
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
  'nylon-windbreaker': require('../../../assets/fabric/optimized/garment-nylon-windbreaker-mobile.webp'),
  'linen-shirt': require('../../../assets/fabric/optimized/garment-linen-shirt-mobile.webp'),
  'hemp-chore-jacket': require('../../../assets/fabric/optimized/garment-hemp-chore-jacket-mobile.webp'),
  'polyester-fleece': require('../../../assets/fabric/optimized/garment-polyester-fleece-mobile.webp'),
  'titanium-glasses': require('../../../assets/fabric/optimized/garment-titanium-glasses-mobile.webp'),
  'acetate-glasses': require('../../../assets/fabric/optimized/garment-acetate-glasses-mobile.webp'),
  'cashmere-sweater': require('../../../assets/fabric/optimized/garment-cashmere-sweater-mobile.webp'),
  'calf-hair-jacket': require('../../../assets/fabric/optimized/garment-calf-hair-jacket-mobile.webp'),
  'leather-moto-jacket': require('../../../assets/fabric/optimized/garment-leather-moto-jacket-mobile.webp'),
  'viscose-dress': require('../../../assets/fabric/optimized/garment-viscose-dress-mobile.webp'),
  'cotton-oxford-shirt': require('../../../assets/fabric/optimized/garment-cotton-oxford-shirt-mobile.webp'),
};
export const GARMENT_TABLET_ASSETS: Record<string, ImageSourcePropType> = {
  'silk-shirt': require('../../../assets/fabric/optimized/garment-silk-shirt-tablet.webp'),
  'wool-sweater': require('../../../assets/fabric/optimized/garment-wool-sweater-tablet.webp'),
  'suede-jacket': require('../../../assets/fabric/optimized/garment-suede-jacket-tablet.webp'),
  'leather-jacket': require('../../../assets/fabric/optimized/garment-leather-jacket-tablet.webp'),
  'denim-jeans': require('../../../assets/fabric/optimized/garment-denim-jeans-tablet.webp'),
  'velvet-jacket': require('../../../assets/fabric/optimized/garment-velvet-jacket-tablet.webp'),
  'shearling-coat': require('../../../assets/fabric/optimized/garment-shearling-coat-tablet.webp'),
  'nylon-windbreaker': require('../../../assets/fabric/optimized/garment-nylon-windbreaker-tablet.webp'),
  'linen-shirt': require('../../../assets/fabric/optimized/garment-linen-shirt-tablet.webp'),
  'hemp-chore-jacket': require('../../../assets/fabric/optimized/garment-hemp-chore-jacket-tablet.webp'),
  'polyester-fleece': require('../../../assets/fabric/optimized/garment-polyester-fleece-tablet.webp'),
  'titanium-glasses': require('../../../assets/fabric/optimized/garment-titanium-glasses-tablet.webp'),
  'acetate-glasses': require('../../../assets/fabric/optimized/garment-acetate-glasses-tablet.webp'),
  'cashmere-sweater': require('../../../assets/fabric/optimized/garment-cashmere-sweater-tablet.webp'),
  'calf-hair-jacket': require('../../../assets/fabric/optimized/garment-calf-hair-jacket-tablet.webp'),
  'leather-moto-jacket': require('../../../assets/fabric/optimized/garment-leather-moto-jacket-tablet.webp'),
  'viscose-dress': require('../../../assets/fabric/optimized/garment-viscose-dress-tablet.webp'),
  'cotton-oxford-shirt': require('../../../assets/fabric/optimized/garment-cotton-oxford-shirt-tablet.webp'),
};
export function useGarmentAssets() {
  const { width } = useWindowDimensions();
  return width * PixelRatio.get() >= 640 ? GARMENT_TABLET_ASSETS : GARMENT_ASSETS;
}

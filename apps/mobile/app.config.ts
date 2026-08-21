import type { ConfigContext, ExpoConfig } from 'expo/config';

import { brand } from './src/config/brand';

const TECHNICAL_IDENTITY = {
  slug: 'fitcheck',
  scheme: 'fitcheck',
  bundleIdentifier: 'io.atinuda.fitcheck',
  androidPackage: 'io.atinuda.fitcheck',
} as const;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: brand.name,
  slug: TECHNICAL_IDENTITY.slug,
  version: '0.1.0',
  orientation: 'portrait',
  scheme: TECHNICAL_IDENTITY.scheme,
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  ios: {
    ...config.ios,
    supportsTablet: true,
    bundleIdentifier: TECHNICAL_IDENTITY.bundleIdentifier,
  },
  android: {
    ...config.android,
    package: TECHNICAL_IDENTITY.androidPackage,
    adaptiveIcon: {
      ...config.android?.adaptiveIcon,
      backgroundColor: '#ffffff',
    },
  },
  web: {
    ...config.web,
    bundler: 'metro',
    output: 'static',
  },
  plugins: [
    'expo-router',
    [
      'expo-image-picker',
      {
        photosPermission: brand.permissions.photos,
        cameraPermission: brand.permissions.camera,
      },
    ],
  ],
  experiments: {
    ...config.experiments,
    typedRoutes: true,
  },
});

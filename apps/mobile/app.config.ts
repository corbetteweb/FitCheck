import type { ConfigContext, ExpoConfig } from 'expo/config';

// Expo evaluates this config in Node. Keep shared brand values data-only so
// config loading does not depend on resolving TypeScript application modules.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const brand = require('./brand.config.json') as {
  name: string;
  permissions: { photos: string; camera: string };
};

const TECHNICAL_IDENTITY = {
  slug: 'fitcheck',
  scheme: 'fitcheck',
  bundleIdentifier: 'io.atinuda.fitcheck',
  androidPackage: 'io.atinuda.fitcheck',
} as const;

const BLOCKED_ANDROID_PERMISSIONS = [
  'android.permission.RECORD_AUDIO',
  'android.permission.SYSTEM_ALERT_WINDOW',
] as const;

const BRAND_ASSETS = {
  appIcon: './assets/branding/wearence-app-icon.png',
} as const;

type ExpoConfigWithNewArchitecture = ExpoConfig & {
  newArchEnabled?: boolean;
};

export default ({ config }: ConfigContext): ExpoConfig => {
  const appConfig: ExpoConfigWithNewArchitecture = {
    ...config,
    name: brand.name,
    slug: TECHNICAL_IDENTITY.slug,
    version: '0.1.0',
    // Wearence is intentionally responsive: phones and tablets may rotate freely.
    orientation: 'default',
    scheme: TECHNICAL_IDENTITY.scheme,
    icon: BRAND_ASSETS.appIcon,
    userInterfaceStyle: 'automatic',
    newArchEnabled: true,
    ios: {
      ...config.ios,
      supportsTablet: true,
      bundleIdentifier: TECHNICAL_IDENTITY.bundleIdentifier,
      icon: BRAND_ASSETS.appIcon,
    },
    android: {
      ...config.android,
      package: TECHNICAL_IDENTITY.androidPackage,
      blockedPermissions: [...BLOCKED_ANDROID_PERMISSIONS],
      icon: BRAND_ASSETS.appIcon,
      adaptiveIcon: {
        ...config.android?.adaptiveIcon,
        foregroundImage: BRAND_ASSETS.appIcon,
        backgroundColor: '#F7F2E9',
      },
    },
    web: {
      ...config.web,
      bundler: 'metro',
      // Outfit IDs are created on-device; browser deep links resolve at runtime.
      output: 'single',
    },
    plugins: [
      // SDK 57 opts into web-only async route chunks; native bundle behavior
      // remains synchronous so iOS/Android navigation is unchanged.
      ['expo-router', { asyncRoutes: { web: true, android: false, ios: false } }],
      [
        'expo-image-picker',
        {
          photosPermission: brand.permissions.photos,
          cameraPermission: brand.permissions.camera,
          microphonePermission: false,
        },
      ],
      // Device unlock (docs/accounts.md): the session is kept in secure storage and opened
      // with the device's fingerprint, face or PIN.
      'expo-secure-store',
      ['expo-local-authentication', { faceIDPermission: `Allow ${brand.name} to use Face ID to unlock your account.` }],
    ],
    experiments: {
      ...config.experiments,
      typedRoutes: true,
    },
    extra: {
      ...config.extra,
      eas: {
        ...(config.extra?.eas as Record<string, unknown> | undefined),
        projectId: '82adfeb4-2c78-4d2a-b7a9-5e050619d3b1',
      },
    },
  };

  return appConfig;
};

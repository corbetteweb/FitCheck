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

// Expo modules and the default template request permissions Wearence does not use.
// Photos and camera stay; video audio capture and overlay windows are stripped from
// the merged Android manifest so store listings and installs show only what we need.
const BLOCKED_ANDROID_PERMISSIONS = [
  'android.permission.RECORD_AUDIO',
  'android.permission.SYSTEM_ALERT_WINDOW',
] as const;

const BRAND_ASSETS = {
  appIcon: './assets/branding/wearence-app-icon-solid.png',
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
    orientation: 'portrait',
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
      output: 'static',
    },
    plugins: [
      'expo-router',
      [
        'expo-image-picker',
        {
          photosPermission: brand.permissions.photos,
          cameraPermission: brand.permissions.camera,
          microphonePermission: false,
        },
      ],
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

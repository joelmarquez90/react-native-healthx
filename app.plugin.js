/**
 * Expo Config Plugin for react-native-healthx
 *
 * Automatically configures iOS HealthKit and Android Health Connect
 *
 * Usage in app.json or app.config.js:
 *
 * {
 *   "expo": {
 *     "plugins": [
 *       ["react-native-healthx", {
 *         "healthSharePermission": "Custom health share description",
 *         "healthUpdatePermission": "Custom health update description"
 *       }]
 *     ]
 *   }
 * }
 */

const {
  withEntitlementsPlist,
  withInfoPlist,
  withAndroidManifest,
} = require('@expo/config-plugins');

// Default permission strings
const DEFAULT_HEALTH_SHARE = 'Allow $(PRODUCT_NAME) to read your health data';
const DEFAULT_HEALTH_UPDATE = 'Allow $(PRODUCT_NAME) to save health data';

/**
 * Configure iOS HealthKit
 */
function withHealthKitIOS(config, options = {}) {
  const { healthSharePermission, healthUpdatePermission } = options;

  // Add Info.plist permissions
  config = withInfoPlist(config, (config) => {
    config.modResults.NSHealthShareUsageDescription =
      healthSharePermission ||
      config.modResults.NSHealthShareUsageDescription ||
      DEFAULT_HEALTH_SHARE;

    config.modResults.NSHealthUpdateUsageDescription =
      healthUpdatePermission ||
      config.modResults.NSHealthUpdateUsageDescription ||
      DEFAULT_HEALTH_UPDATE;

    return config;
  });

  // Add HealthKit entitlements
  config = withEntitlementsPlist(config, (config) => {
    config.modResults['com.apple.developer.healthkit'] = true;

    if (!Array.isArray(config.modResults['com.apple.developer.healthkit.access'])) {
      config.modResults['com.apple.developer.healthkit.access'] = [];
    }

    return config;
  });

  return config;
}

/**
 * Configure Android Health Connect
 */
function withHealthConnectAndroid(config) {
  return withAndroidManifest(config, async (config) => {
    const androidManifest = config.modResults.manifest;

    // Ensure we have the necessary structure
    if (!androidManifest['uses-permission']) {
      androidManifest['uses-permission'] = [];
    }

    // Add Health Connect permissions
    const healthPermissions = [
      'android.permission.health.READ_SLEEP',
      'android.permission.health.WRITE_SLEEP',
    ];

    for (const permission of healthPermissions) {
      const exists = androidManifest['uses-permission'].some(
        (p) => p.$?.['android:name'] === permission
      );

      if (!exists) {
        androidManifest['uses-permission'].push({
          $: { 'android:name': permission },
        });
      }
    }

    // Add queries for Health Connect
    if (!androidManifest.queries) {
      androidManifest.queries = [];
    }

    const healthConnectQuery = {
      package: [{ $: { 'android:name': 'com.google.android.apps.healthdata' } }],
    };

    const queryExists = androidManifest.queries.some(
      (q) => q.package?.[0]?.$?.['android:name'] === 'com.google.android.apps.healthdata'
    );

    if (!queryExists) {
      androidManifest.queries.push(healthConnectQuery);
    }

    // Add intent filter for Health Connect permissions rationale
    const mainApplication = androidManifest.application?.[0];
    if (mainApplication?.activity?.[0]) {
      const activity = mainApplication.activity[0];

      if (!activity['intent-filter']) {
        activity['intent-filter'] = [];
      }

      const intentFilterExists = activity['intent-filter'].some(
        (filter) =>
          filter.action?.[0]?.$?.['android:name'] ===
          'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE'
      );

      if (!intentFilterExists) {
        activity['intent-filter'].push({
          action: [
            {
              $: {
                'android:name': 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE',
              },
            },
          ],
        });
      }
    }

    return config;
  });
}

/**
 * Main plugin function
 *
 * @param {import('@expo/config-plugins').ExpoConfig} config
 * @param {Object} options
 * @param {string} [options.healthSharePermission] - iOS health share permission description
 * @param {string} [options.healthUpdatePermission] - iOS health update permission description
 */
function withHealthX(config, options = {}) {
  // Apply iOS configuration
  config = withHealthKitIOS(config, options);

  // Apply Android configuration
  config = withHealthConnectAndroid(config);

  return config;
}

module.exports = withHealthX;

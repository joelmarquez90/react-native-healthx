import {
  ConfigPlugin,
  withInfoPlist,
  withEntitlementsPlist,
  withAndroidManifest,
} from '@expo/config-plugins';

type HealthPermission =
  | 'READ_SLEEP'
  | 'WRITE_SLEEP'
  | 'READ_STEPS'
  | 'WRITE_STEPS'
  | 'READ_DISTANCE'
  | 'WRITE_DISTANCE'
  | 'READ_HEART_RATE'
  | 'WRITE_HEART_RATE'
  | 'READ_ACTIVE_CALORIES_BURNED'
  | 'WRITE_ACTIVE_CALORIES_BURNED'
  | 'READ_TOTAL_CALORIES_BURNED'
  | 'WRITE_TOTAL_CALORIES_BURNED'
  | 'READ_EXERCISE'
  | 'WRITE_EXERCISE';

interface HealthXPluginProps {
  /**
   * Health Connect permissions for Android
   * @example ['READ_SLEEP', 'WRITE_SLEEP', 'READ_STEPS']
   */
  healthPermissions?: HealthPermission[];

  /**
   * Description shown to users when requesting read access to health data on iOS
   * @example "This app needs access to your health data to track your sleep patterns."
   */
  NSHealthShareUsageDescription?: string;

  /**
   * Description shown to users when requesting write access to health data on iOS
   * @example "This app needs to save your health data to track your progress."
   */
  NSHealthUpdateUsageDescription?: string;

  /**
   * Enable HealthKit background delivery on iOS
   * @default false
   */
  enableBackgroundDelivery?: boolean;
}

const HEALTH_PERMISSION_MAP: Record<HealthPermission, string> = {
  READ_SLEEP: 'android.permission.health.READ_SLEEP',
  WRITE_SLEEP: 'android.permission.health.WRITE_SLEEP',
  READ_STEPS: 'android.permission.health.READ_STEPS',
  WRITE_STEPS: 'android.permission.health.WRITE_STEPS',
  READ_DISTANCE: 'android.permission.health.READ_DISTANCE',
  WRITE_DISTANCE: 'android.permission.health.WRITE_DISTANCE',
  READ_HEART_RATE: 'android.permission.health.READ_HEART_RATE',
  WRITE_HEART_RATE: 'android.permission.health.WRITE_HEART_RATE',
  READ_ACTIVE_CALORIES_BURNED: 'android.permission.health.READ_ACTIVE_CALORIES_BURNED',
  WRITE_ACTIVE_CALORIES_BURNED: 'android.permission.health.WRITE_ACTIVE_CALORIES_BURNED',
  READ_TOTAL_CALORIES_BURNED: 'android.permission.health.READ_TOTAL_CALORIES_BURNED',
  WRITE_TOTAL_CALORIES_BURNED: 'android.permission.health.WRITE_TOTAL_CALORIES_BURNED',
  READ_EXERCISE: 'android.permission.health.READ_EXERCISE',
  WRITE_EXERCISE: 'android.permission.health.WRITE_EXERCISE',
};

/**
 * Configure iOS Info.plist with HealthKit usage descriptions
 */
const withHealthXInfoPlist: ConfigPlugin<HealthXPluginProps> = (config, props) => {
  return withInfoPlist(config, (config) => {
    if (props.NSHealthShareUsageDescription) {
      config.modResults.NSHealthShareUsageDescription = props.NSHealthShareUsageDescription;
    }
    if (props.NSHealthUpdateUsageDescription) {
      config.modResults.NSHealthUpdateUsageDescription = props.NSHealthUpdateUsageDescription;
    }

    // Add HealthKit to UIRequiredDeviceCapabilities if not already present
    const capabilities = config.modResults.UIRequiredDeviceCapabilities || [];
    if (Array.isArray(capabilities) && !capabilities.includes('healthkit')) {
      config.modResults.UIRequiredDeviceCapabilities = [...capabilities, 'healthkit'];
    }

    return config;
  });
};

/**
 * Configure iOS entitlements for HealthKit
 */
const withHealthXEntitlements: ConfigPlugin<HealthXPluginProps> = (config, props) => {
  return withEntitlementsPlist(config, (config) => {
    // Enable HealthKit entitlement
    config.modResults['com.apple.developer.healthkit'] = true;

    // Add HealthKit access types
    const healthKitAccess: string[] = ['health-records'];
    if (props.enableBackgroundDelivery) {
      healthKitAccess.push('health-kit-background-delivery');
    }
    config.modResults['com.apple.developer.healthkit.access'] = healthKitAccess;

    return config;
  });
};

/**
 * Configure Android manifest with Health Connect permissions and queries
 */
const withHealthXAndroidManifest: ConfigPlugin<HealthXPluginProps> = (config, props) => {
  return withAndroidManifest(config, (config) => {
    const manifest = config.modResults;

    // Add Health Connect permissions
    const permissions = props.healthPermissions || ['READ_SLEEP', 'WRITE_SLEEP'];
    const androidPermissions = permissions.map((p) => HEALTH_PERMISSION_MAP[p]);

    // Get existing permissions or initialize empty array
    const existingPermissions = manifest.manifest['uses-permission'] || [];
    const existingPermissionNames = existingPermissions.map(
      (p: any) => p.$?.['android:name']
    );

    // Add new permissions that don't already exist
    for (const permission of androidPermissions) {
      if (!existingPermissionNames.includes(permission)) {
        existingPermissions.push({
          $: { 'android:name': permission },
        });
      }
    }
    manifest.manifest['uses-permission'] = existingPermissions;

    // Add Health Connect queries
    const queries = manifest.manifest.queries || [];
    const healthConnectPackage = 'com.google.android.apps.healthdata';

    // Check if Health Connect package is already in queries
    let hasHealthConnectQuery = false;
    for (const query of queries) {
      const packages = query.package || [];
      for (const pkg of packages) {
        if (pkg.$?.['android:name'] === healthConnectPackage) {
          hasHealthConnectQuery = true;
          break;
        }
      }
    }

    if (!hasHealthConnectQuery) {
      if (queries.length === 0) {
        queries.push({ package: [] });
      }
      if (!queries[0].package) {
        queries[0].package = [];
      }
      queries[0].package.push({
        $: { 'android:name': healthConnectPackage },
      });
    }
    manifest.manifest.queries = queries;

    // Add Health Connect permission rationale activity to application
    const application = manifest.manifest.application?.[0] as any;
    if (application) {
      const activities = application.activity || [];
      const activityAliases = application['activity-alias'] || [];

      // Check if permission rationale activity already exists
      const hasPermissionActivity = activities.some(
        (a: any) =>
          a.$?.['android:name'] ===
          'androidx.health.connect.client.PermissionController$PermissionRequestActivity'
      );

      if (!hasPermissionActivity) {
        activities.push({
          $: {
            'android:name':
              'androidx.health.connect.client.PermissionController$PermissionRequestActivity',
            'android:exported': 'true',
          },
          'intent-filter': [
            {
              action: [
                {
                  $: { 'android:name': 'androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE' },
                },
              ],
            },
          ],
        });
      }

      // Check if ViewPermissionUsageActivity alias already exists
      const hasPermissionAlias = activityAliases.some(
        (a: any) => a.$?.['android:name'] === 'ViewPermissionUsageActivity'
      );

      if (!hasPermissionAlias) {
        // Get the main activity name for the target
        const mainActivity = activities.find((a: any) =>
          a['intent-filter']?.some((f: any) =>
            f.action?.some((act: any) => act.$?.['android:name'] === 'android.intent.action.MAIN')
          )
        );
        const mainActivityName = mainActivity?.$?.['android:name'] || '.MainActivity';

        activityAliases.push({
          $: {
            'android:name': 'ViewPermissionUsageActivity',
            'android:exported': 'true',
            'android:permission': 'android.permission.START_VIEW_PERMISSION_USAGE',
            'android:targetActivity': mainActivityName,
          },
          'intent-filter': [
            {
              action: [
                {
                  $: { 'android:name': 'android.intent.action.VIEW_PERMISSION_USAGE' },
                },
              ],
              category: [
                {
                  $: { 'android:name': 'android.intent.category.HEALTH_PERMISSIONS' },
                },
              ],
            },
          ],
        });
      }

      application.activity = activities;
      application['activity-alias'] = activityAliases;
    }

    return config;
  });
};

/**
 * Expo config plugin for react-native-healthx
 *
 * Configures iOS HealthKit and Android Health Connect for Expo managed workflow.
 *
 * @example
 * // app.config.ts or app.json
 * {
 *   "plugins": [
 *     [
 *       "react-native-healthx",
 *       {
 *         "healthPermissions": ["READ_SLEEP", "WRITE_SLEEP", "READ_STEPS"],
 *         "NSHealthShareUsageDescription": "This app needs access to your health data.",
 *         "NSHealthUpdateUsageDescription": "This app needs to save your health data.",
 *         "enableBackgroundDelivery": false
 *       }
 *     ]
 *   ]
 * }
 */
const withHealthX: ConfigPlugin<HealthXPluginProps | void> = (config, props = {}) => {
  const pluginProps: HealthXPluginProps = props || {};

  // Set defaults
  const finalProps: HealthXPluginProps = {
    healthPermissions: pluginProps.healthPermissions || ['READ_SLEEP', 'WRITE_SLEEP'],
    NSHealthShareUsageDescription:
      pluginProps.NSHealthShareUsageDescription ||
      'This app needs access to your health data to provide health insights.',
    NSHealthUpdateUsageDescription:
      pluginProps.NSHealthUpdateUsageDescription ||
      'This app needs to save your health data to track your progress.',
    enableBackgroundDelivery: pluginProps.enableBackgroundDelivery || false,
  };

  // Apply iOS configurations
  config = withHealthXInfoPlist(config, finalProps);
  config = withHealthXEntitlements(config, finalProps);

  // Apply Android configurations
  config = withHealthXAndroidManifest(config, finalProps);

  return config;
};

export default withHealthX;

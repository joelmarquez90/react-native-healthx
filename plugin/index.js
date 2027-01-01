const {
  createRunOncePlugin,
  withAndroidManifest,
  withEntitlementsPlist,
  withInfoPlist,
} = require('expo/config-plugins');

const HEALTH_PERMISSION_MAP = {
  READ_SLEEP: 'android.permission.health.READ_SLEEP',
  WRITE_SLEEP: 'android.permission.health.WRITE_SLEEP',
  READ_STEPS: 'android.permission.health.READ_STEPS',
  WRITE_STEPS: 'android.permission.health.WRITE_STEPS',
  READ_DISTANCE: 'android.permission.health.READ_DISTANCE',
  WRITE_DISTANCE: 'android.permission.health.WRITE_DISTANCE',
  READ_HEART_RATE: 'android.permission.health.READ_HEART_RATE',
  WRITE_HEART_RATE: 'android.permission.health.WRITE_HEART_RATE',
  READ_ACTIVE_CALORIES_BURNED:
    'android.permission.health.READ_ACTIVE_CALORIES_BURNED',
  WRITE_ACTIVE_CALORIES_BURNED:
    'android.permission.health.WRITE_ACTIVE_CALORIES_BURNED',
  READ_TOTAL_CALORIES_BURNED:
    'android.permission.health.READ_TOTAL_CALORIES_BURNED',
  WRITE_TOTAL_CALORIES_BURNED:
    'android.permission.health.WRITE_TOTAL_CALORIES_BURNED',
  READ_EXERCISE: 'android.permission.health.READ_EXERCISE',
  WRITE_EXERCISE: 'android.permission.health.WRITE_EXERCISE',
};

const DEFAULT_SHARE_DESCRIPTION =
  'This app reads the health and fitness data you choose to share.';

function withHealthXInfoPlist(config, props) {
  return withInfoPlist(config, (mod) => {
    mod.modResults.NSHealthShareUsageDescription =
      props.NSHealthShareUsageDescription ??
      mod.modResults.NSHealthShareUsageDescription ??
      DEFAULT_SHARE_DESCRIPTION;

    if (props.NSHealthUpdateUsageDescription) {
      mod.modResults.NSHealthUpdateUsageDescription =
        props.NSHealthUpdateUsageDescription;
    }

    return mod;
  });
}

function withHealthXEntitlements(config, props) {
  return withEntitlementsPlist(config, (mod) => {
    mod.modResults['com.apple.developer.healthkit'] = true;

    if (props.enableBackgroundDelivery) {
      mod.modResults['com.apple.developer.healthkit.background-delivery'] =
        true;
    }

    return mod;
  });
}

function hasAndroidPackageQuery(manifest, packageName) {
  return (manifest.manifest.queries ?? []).some((query) =>
    query.package?.some((item) => item.$['android:name'] === packageName)
  );
}

function withHealthXAndroidManifest(config, props) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults;
    // Expo hosts can still target API 24. On older systems HealthXPackage
    // registers an availability-only module and never loads the API 26 client.
    const root = manifest.manifest;
    root.$['xmlns:tools'] ??= 'http://schemas.android.com/tools';
    root['uses-sdk'] ??= [];
    root['uses-sdk'][0] ??= { $: {} };
    const sdk = root['uses-sdk'][0].$;
    const overrides = new Set(
      (sdk['tools:overrideLibrary'] ?? '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
    );
    overrides.add('androidx.health.connect.client');
    sdk['tools:overrideLibrary'] = [...overrides].join(',');
    manifest.manifest.queries ??= [];
    const permissions = props.healthPermissions ?? [];
    const existingPermissions = manifest.manifest['uses-permission'] ?? [];
    const existingNames = new Set(
      existingPermissions.map((item) => item.$['android:name'])
    );

    for (const permission of permissions) {
      const permissionName = HEALTH_PERMISSION_MAP[permission];
      if (!permissionName || existingNames.has(permissionName)) continue;
      existingPermissions.push({ $: { 'android:name': permissionName } });
      existingNames.add(permissionName);
    }

    manifest.manifest['uses-permission'] = existingPermissions;

    const healthConnectPackage = 'com.google.android.apps.healthdata';
    if (!hasAndroidPackageQuery(manifest, healthConnectPackage)) {
      manifest.manifest.queries.push({
        package: [{ $: { 'android:name': healthConnectPackage } }],
      });
    }

    return mod;
  });
}

function withHealthX(config, props = {}) {
  const configuredProps = {
    ...props,
    healthPermissions: props.healthPermissions ?? [],
    enableBackgroundDelivery: props.enableBackgroundDelivery ?? false,
  };

  let updated = withHealthXInfoPlist(config, configuredProps);
  updated = withHealthXEntitlements(updated, configuredProps);
  updated = withHealthXAndroidManifest(updated, configuredProps);
  return updated;
}

module.exports = createRunOncePlugin(
  withHealthX,
  require('../package.json').name,
  require('../package.json').version
);

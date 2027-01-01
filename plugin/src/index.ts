import type { ConfigPlugin } from 'expo/config-plugins';

export type HealthPermission =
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

export type HealthXPluginProps = {
  healthPermissions?: readonly HealthPermission[];
  NSHealthShareUsageDescription?: string;
  NSHealthUpdateUsageDescription?: string;
  enableBackgroundDelivery?: boolean;
};

// Use the same implementation for local development, source installs and npm.
const withHealthX: ConfigPlugin<HealthXPluginProps | void> = require('../index.js');

export default withHealthX;

/**
 * Permission types for health data access
 */

/**
 * Available health data types that can be accessed
 */
export type HealthDataType = 'sleep' | 'workouts';

/**
 * Access level for a specific health data type
 */
export interface DataTypeAccess {
  /** Permission to read data */
  read: boolean;
  /** Permission to write data */
  write: boolean;
}

/**
 * Permission request configuration
 */
export type PermissionRequest = {
  [K in HealthDataType]?: Partial<DataTypeAccess>;
};

/**
 * Result of a permission request
 */
export type PermissionResult = {
  [K in HealthDataType]?: DataTypeAccess;
};

/**
 * Current permission status
 */
export type PermissionStatus =
  | 'granted'
  | 'denied'
  | 'not_determined'
  | 'unknown';

/**
 * Detailed permission status for a data type
 */
export interface DataTypePermissionStatus {
  read: PermissionStatus;
  write: PermissionStatus;
}

/**
 * Full permission status for all data types
 */
export type FullPermissionStatus = {
  [K in HealthDataType]?: DataTypePermissionStatus;
};

/**
 * Platform-specific permission notes
 */
export interface PermissionNotes {
  /**
   * iOS: Sleep data write is not supported by HealthKit through this library
   * Android: Full read/write support available
   */
  sleep: {
    ios: {
      read: boolean;
      write: boolean;
    };
    android: {
      read: boolean;
      write: boolean;
    };
  };
  workouts: {
    ios: {
      read: boolean;
      write: boolean;
    };
    android: {
      read: boolean;
      write: boolean;
    };
  };
}

/**
 * Platform capabilities for each data type
 */
export const PLATFORM_CAPABILITIES: PermissionNotes = {
  sleep: {
    ios: {
      read: true,
      write: false, // HealthKit doesn't support sleep write through this API
    },
    android: {
      read: true,
      write: true,
    },
  },
  workouts: {
    ios: {
      read: true,
      write: false,
    },
    android: {
      read: true,
      write: false,
    },
  },
};

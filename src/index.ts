/**
 * react-native-healthx
 *
 * Unified cross-platform health data API for React Native
 * Supports iOS HealthKit and Android Health Connect
 */

import { Platform } from 'react-native';
import type {
  AvailabilityStatus,
  PermissionRequest,
  PermissionResult,
  FullPermissionStatus,
  SleepModule,
  GetSleepSessionsOptions,
  WriteSleepSessionOptions,
  AggregateSleepOptions,
  SleepSession,
  SleepAggregateResult,
  WorkoutModule,
} from './types';
import type { PlatformAdapter } from './adapters/types';
import { HealthKitAdapter } from './adapters/ios';
import { HealthConnectAdapter } from './adapters/android';

// Re-export all types
export * from './types';

/**
 * Main HealthX class providing unified access to health data
 */
class HealthX {
  private _initialized = false;
  private _adapter: PlatformAdapter | null = null;
  private _sleep: SleepModule | null = null;
  private _workouts: WorkoutModule | null = null;

  /**
   * Get the platform-specific adapter
   */
  private _getAdapter(): PlatformAdapter {
    if (!this._adapter) {
      if (Platform.OS === 'ios') {
        this._adapter = new HealthKitAdapter();
      } else if (Platform.OS === 'android') {
        this._adapter = new HealthConnectAdapter();
      } else {
        throw new Error('HealthX is only supported on iOS and Android');
      }
    }
    return this._adapter;
  }

  /**
   * Check if health data is available on this device
   */
  async checkAvailability(): Promise<AvailabilityStatus> {
    try {
      const adapter = this._getAdapter();
      return adapter.checkAvailability();
    } catch (error) {
      return {
        isAvailable: false,
        reason: 'not_supported',
        message:
          error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  /**
   * Initialize the HealthX library
   * Must be called before accessing any health data
   */
  async initialize(): Promise<boolean> {
    if (this._initialized) {
      return true;
    }

    const adapter = this._getAdapter();
    const success = await adapter.initialize();

    if (success) {
      this._initialized = true;
    }

    return success;
  }

  /**
   * Check if the library has been initialized
   */
  isInitialized(): boolean {
    return this._initialized;
  }

  /**
   * Request permissions for health data access
   */
  async requestPermissions(
    request: PermissionRequest
  ): Promise<PermissionResult> {
    this._ensureInitialized();
    const adapter = this._getAdapter();
    return adapter.requestPermissions(request);
  }

  /**
   * Get current permission status for health data
   */
  async getPermissionStatus(): Promise<FullPermissionStatus> {
    this._ensureInitialized();
    const adapter = this._getAdapter();
    return adapter.getPermissionStatus();
  }

  /**
   * Open the system health app settings
   */
  async openHealthSettings(): Promise<void> {
    this._ensureInitialized();
    const adapter = this._getAdapter();
    await adapter.openHealthSettings();
  }

  /**
   * Sleep data module
   */
  get sleep(): SleepModule {
    this._ensureInitialized();

    if (!this._sleep) {
      const adapter = this._getAdapter();
      const sleepAdapter = adapter.getSleepAdapter();

      this._sleep = {
        getSessions: (
          options: GetSleepSessionsOptions
        ): Promise<SleepSession[]> => {
          return sleepAdapter.getSessions(options);
        },

        writeSession: (options: WriteSleepSessionOptions): Promise<string> => {
          return sleepAdapter.writeSession(options);
        },

        deleteSession: (id: string): Promise<boolean> => {
          return sleepAdapter.deleteSession(id);
        },

        aggregate: (
          options: AggregateSleepOptions
        ): Promise<SleepAggregateResult> => {
          return sleepAdapter.aggregate(options);
        },

        getLatestSession: async (): Promise<SleepSession | null> => {
          const now = new Date();
          const thirtyDaysAgo = new Date(
            now.getTime() - 30 * 24 * 60 * 60 * 1000
          );

          const sessions = await sleepAdapter.getSessions({
            startDate: thirtyDaysAgo.toISOString(),
            endDate: now.toISOString(),
            limit: 1,
            ascending: false,
          });

          return sessions.length > 0 ? sessions[0]! : null;
        },
      };
    }

    return this._sleep;
  }

  get workouts(): WorkoutModule {
    this._ensureInitialized();

    if (!this._workouts) {
      this._workouts = this._getAdapter().getWorkoutAdapter();
    }

    return this._workouts;
  }

  /**
   * Get the current platform
   */
  getPlatform(): 'ios' | 'android' | 'unsupported' {
    if (Platform.OS === 'ios') return 'ios';
    if (Platform.OS === 'android') return 'android';
    return 'unsupported';
  }

  /**
   * Check if write operations are supported on current platform
   */
  supportsWrite(): boolean {
    return Platform.OS === 'android';
  }

  private _ensureInitialized(): void {
    if (!this._initialized) {
      throw new Error('HealthX not initialized. Call initialize() first.');
    }
  }
}

// Export singleton instance
const healthx = new HealthX();
export default healthx;

// Also export the class for testing
export { HealthX };

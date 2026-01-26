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
} from './types';

// Re-export all types
export * from './types';

/**
 * Main HealthX class providing unified access to health data
 */
class HealthX {
  private _initialized = false;
  private _sleep: SleepModule | null = null;

  /**
   * Check if health data is available on this device
   */
  async checkAvailability(): Promise<AvailabilityStatus> {
    // TODO: Implement native availability check
    if (Platform.OS === 'ios') {
      // Check HealthKit availability
      return {
        isAvailable: true,
        message: 'HealthKit is available',
      };
    } else if (Platform.OS === 'android') {
      // Check Health Connect availability
      return {
        isAvailable: true,
        message: 'Health Connect is available',
      };
    }

    return {
      isAvailable: false,
      reason: 'not_supported',
      message: 'Health data is only available on iOS and Android',
    };
  }

  /**
   * Initialize the HealthX library
   * Must be called before accessing any health data
   */
  async initialize(): Promise<boolean> {
    if (this._initialized) {
      return true;
    }

    const availability = await this.checkAvailability();
    if (!availability.isAvailable) {
      throw new Error(availability.message || 'Health data not available');
    }

    // TODO: Initialize native modules
    this._initialized = true;
    return true;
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

    // TODO: Implement native permission request
    const result: PermissionResult = {};

    if (request.sleep) {
      result.sleep = {
        read: request.sleep.read ?? false,
        write: Platform.OS === 'android' ? (request.sleep.write ?? false) : false,
      };
    }

    return result;
  }

  /**
   * Get current permission status for health data
   */
  async getPermissionStatus(): Promise<FullPermissionStatus> {
    this._ensureInitialized();

    // TODO: Implement native permission status check
    return {
      sleep: {
        read: 'not_determined',
        write: 'not_determined',
      },
    };
  }

  /**
   * Open the system health app settings
   */
  async openHealthSettings(): Promise<void> {
    this._ensureInitialized();
    // TODO: Implement native settings opener
  }

  /**
   * Sleep data module
   */
  get sleep(): SleepModule {
    this._ensureInitialized();

    if (!this._sleep) {
      // TODO: Initialize sleep module with native adapter
      this._sleep = this._createSleepModule();
    }

    return this._sleep;
  }

  /**
   * Get the current platform
   */
  getPlatform(): 'ios' | 'android' | 'unsupported' {
    if (Platform.OS === 'ios') return 'ios';
    if (Platform.OS === 'android') return 'android';
    return 'unsupported';
  }

  private _ensureInitialized(): void {
    if (!this._initialized) {
      throw new Error(
        'HealthX not initialized. Call initialize() first.'
      );
    }
  }

  private _createSleepModule(): SleepModule {
    // TODO: Return platform-specific implementation
    return {
      async getSessions(_options) {
        throw new Error('Not implemented yet');
      },
      async writeSession(_options) {
        throw new Error('Not implemented yet');
      },
      async deleteSession(_id) {
        throw new Error('Not implemented yet');
      },
      async aggregate(_options) {
        throw new Error('Not implemented yet');
      },
      async getLatestSession() {
        throw new Error('Not implemented yet');
      },
    };
  }
}

// Export singleton instance
const healthx = new HealthX();
export default healthx;

// Also export the class for testing
export { HealthX };

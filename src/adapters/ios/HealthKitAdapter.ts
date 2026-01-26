/**
 * iOS HealthKit Adapter
 *
 * Implements the PlatformAdapter interface for iOS using HealthKit
 */

import type {
  AvailabilityStatus,
  PermissionRequest,
  PermissionResult,
  FullPermissionStatus,
} from '../../types';
import type { PlatformAdapter, SleepAdapter } from '../types';
import { HealthKitSleepAdapter } from './HealthKitSleepAdapter';

export class HealthKitAdapter implements PlatformAdapter {
  readonly platform = 'ios' as const;
  private _sleepAdapter: SleepAdapter | null = null;

  async checkAvailability(): Promise<AvailabilityStatus> {
    // TODO: Call native module to check HealthKit availability
    // NativeModules.HealthXiOS.isAvailable()
    return {
      isAvailable: true,
      message: 'HealthKit is available',
    };
  }

  async initialize(): Promise<boolean> {
    // TODO: Initialize native HealthKit module
    // await NativeModules.HealthXiOS.initialize()
    return true;
  }

  async requestPermissions(
    request: PermissionRequest
  ): Promise<PermissionResult> {
    // TODO: Call native module to request HealthKit permissions
    // await NativeModules.HealthXiOS.requestPermissions(request)

    const result: PermissionResult = {};

    if (request.sleep) {
      // Note: iOS doesn't support writing sleep data through this API
      result.sleep = {
        read: request.sleep.read ?? false,
        write: false, // Always false for iOS
      };
    }

    return result;
  }

  async getPermissionStatus(): Promise<FullPermissionStatus> {
    // TODO: Call native module to get permission status
    // await NativeModules.HealthXiOS.getPermissionStatus()
    return {
      sleep: {
        read: 'not_determined',
        write: 'denied', // iOS doesn't support sleep write
      },
    };
  }

  async openHealthSettings(): Promise<void> {
    // TODO: Call native module to open Health app
    // await NativeModules.HealthXiOS.openHealthSettings()
  }

  getSleepAdapter(): SleepAdapter {
    if (!this._sleepAdapter) {
      this._sleepAdapter = new HealthKitSleepAdapter();
    }
    return this._sleepAdapter;
  }
}

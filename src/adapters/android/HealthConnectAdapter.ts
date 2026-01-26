/**
 * Android Health Connect Adapter
 *
 * Implements the PlatformAdapter interface for Android using Health Connect
 */

import type {
  AvailabilityStatus,
  PermissionRequest,
  PermissionResult,
  FullPermissionStatus,
} from '../../types';
import type { PlatformAdapter, SleepAdapter } from '../types';
import { HealthConnectSleepAdapter } from './HealthConnectSleepAdapter';

export class HealthConnectAdapter implements PlatformAdapter {
  readonly platform = 'android' as const;
  private _sleepAdapter: SleepAdapter | null = null;

  async checkAvailability(): Promise<AvailabilityStatus> {
    // TODO: Call native module to check Health Connect availability
    // const status = await NativeModules.HealthXAndroid.getSdkStatus()

    // Health Connect requires Android 9+ (API 28) or Health Connect app installed
    return {
      isAvailable: true,
      message: 'Health Connect is available',
    };
  }

  async initialize(): Promise<boolean> {
    // TODO: Initialize native Health Connect module
    // await NativeModules.HealthXAndroid.initialize()
    return true;
  }

  async requestPermissions(
    request: PermissionRequest
  ): Promise<PermissionResult> {
    // TODO: Call native module to request Health Connect permissions
    // await NativeModules.HealthXAndroid.requestPermissions(request)

    const result: PermissionResult = {};

    if (request.sleep) {
      // Android supports both read and write for sleep
      result.sleep = {
        read: request.sleep.read ?? false,
        write: request.sleep.write ?? false,
      };
    }

    return result;
  }

  async getPermissionStatus(): Promise<FullPermissionStatus> {
    // TODO: Call native module to get permission status
    // await NativeModules.HealthXAndroid.getPermissionStatus()
    return {
      sleep: {
        read: 'not_determined',
        write: 'not_determined',
      },
    };
  }

  async openHealthSettings(): Promise<void> {
    // TODO: Call native module to open Health Connect app
    // await NativeModules.HealthXAndroid.openHealthConnectSettings()
  }

  getSleepAdapter(): SleepAdapter {
    if (!this._sleepAdapter) {
      this._sleepAdapter = new HealthConnectSleepAdapter();
    }
    return this._sleepAdapter;
  }
}

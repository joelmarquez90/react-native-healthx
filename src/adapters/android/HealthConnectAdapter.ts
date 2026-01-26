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
  PermissionStatus,
} from '../../types';
import type { PlatformAdapter, SleepAdapter } from '../types';
import { NativeHealthX } from '../../NativeHealthX';
import { HealthConnectSleepAdapter } from './HealthConnectSleepAdapter';

export class HealthConnectAdapter implements PlatformAdapter {
  readonly platform = 'android' as const;
  private _sleepAdapter: SleepAdapter | null = null;

  async checkAvailability(): Promise<AvailabilityStatus> {
    const result = await NativeHealthX.isAvailable();
    return {
      isAvailable: result.isAvailable,
      message: result.message,
      reason: result.reason as AvailabilityStatus['reason'],
    };
  }

  async initialize(): Promise<boolean> {
    // Health Connect doesn't require explicit initialization
    // Just verify availability
    const availability = await this.checkAvailability();
    return availability.isAvailable;
  }

  async requestPermissions(
    request: PermissionRequest
  ): Promise<PermissionResult> {
    const nativeResult = await NativeHealthX.requestPermissions({
      sleep: request.sleep,
    });

    const result: PermissionResult = {};

    if (nativeResult.sleep) {
      result.sleep = {
        read: nativeResult.sleep.read,
        write: nativeResult.sleep.write,
      };
    }

    return result;
  }

  async getPermissionStatus(): Promise<FullPermissionStatus> {
    const nativeResult = await NativeHealthX.getPermissionStatus();

    const result: FullPermissionStatus = {};

    if (nativeResult.sleep) {
      result.sleep = {
        read: nativeResult.sleep.read as PermissionStatus,
        write: nativeResult.sleep.write as PermissionStatus,
      };
    }

    return result;
  }

  async openHealthSettings(): Promise<void> {
    await NativeHealthX.openHealthSettings();
  }

  getSleepAdapter(): SleepAdapter {
    if (!this._sleepAdapter) {
      this._sleepAdapter = new HealthConnectSleepAdapter();
    }
    return this._sleepAdapter;
  }
}

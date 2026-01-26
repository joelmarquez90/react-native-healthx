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
  PermissionStatus,
} from '../../types';
import type { PlatformAdapter, SleepAdapter } from '../types';
import { NativeHealthX } from '../../NativeHealthX';
import { HealthKitSleepAdapter } from './HealthKitSleepAdapter';

export class HealthKitAdapter implements PlatformAdapter {
  readonly platform = 'ios' as const;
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
    // HealthKit doesn't require explicit initialization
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
        write: false, // iOS doesn't support sleep write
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
        write: 'denied', // iOS doesn't support sleep write
      };
    }

    return result;
  }

  async openHealthSettings(): Promise<void> {
    await NativeHealthX.openHealthSettings();
  }

  getSleepAdapter(): SleepAdapter {
    if (!this._sleepAdapter) {
      this._sleepAdapter = new HealthKitSleepAdapter();
    }
    return this._sleepAdapter;
  }
}

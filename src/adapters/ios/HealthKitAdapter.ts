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
import { HealthKitWorkoutAdapter } from './HealthKitWorkoutAdapter';

export class HealthKitAdapter implements PlatformAdapter {
  readonly platform = 'ios' as const;
  private _sleepAdapter: SleepAdapter | null = null;
  private _workoutAdapter: HealthKitWorkoutAdapter | null = null;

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
    const permissions: Parameters<typeof NativeHealthX.requestPermissions>[0] =
      {};
    if (request.sleep) permissions.sleep = request.sleep;
    if (request.workouts) {
      // HealthKit workouts are read-only through this package. Do not pass a
      // write request to the native bridge at all.
      permissions.workouts = { read: request.workouts.read };
    }
    const nativeResult = await NativeHealthX.requestPermissions(permissions);

    const result: PermissionResult = {};

    if (nativeResult.sleep) {
      result.sleep = {
        read: nativeResult.sleep.read,
        write: false, // iOS doesn't support sleep write
      };
    }

    if (nativeResult.workouts) {
      result.workouts = {
        read: nativeResult.workouts.read,
        write: false,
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

    if (nativeResult.workouts) {
      result.workouts = {
        read: nativeResult.workouts.read as PermissionStatus,
        write: 'denied',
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

  getWorkoutAdapter(): HealthKitWorkoutAdapter {
    if (!this._workoutAdapter) {
      this._workoutAdapter = new HealthKitWorkoutAdapter();
    }
    return this._workoutAdapter;
  }
}

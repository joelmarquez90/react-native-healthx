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
import { HealthConnectWorkoutAdapter } from './HealthConnectWorkoutAdapter';

export class HealthConnectAdapter implements PlatformAdapter {
  readonly platform = 'android' as const;
  private _sleepAdapter: SleepAdapter | null = null;
  private _workoutAdapter: HealthConnectWorkoutAdapter | null = null;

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
    const permissions: Parameters<typeof NativeHealthX.requestPermissions>[0] =
      {};
    if (request.sleep) permissions.sleep = request.sleep;
    if (request.workouts) {
      // ExerciseSessionRecord is read-only in this API. Keep write opt-ins
      // out of the native request even if a caller supplies one.
      permissions.workouts = { read: request.workouts.read };
    }
    const nativeResult = await NativeHealthX.requestPermissions(permissions);

    const result: PermissionResult = {};

    if (nativeResult.sleep) {
      result.sleep = {
        read: nativeResult.sleep.read,
        write: nativeResult.sleep.write,
      };
    }

    if (nativeResult.workouts) {
      result.workouts = {
        read: nativeResult.workouts.read,
        write: nativeResult.workouts.write,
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

    if (nativeResult.workouts) {
      result.workouts = {
        read: nativeResult.workouts.read as PermissionStatus,
        write: nativeResult.workouts.write as PermissionStatus,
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

  getWorkoutAdapter(): HealthConnectWorkoutAdapter {
    if (!this._workoutAdapter) {
      this._workoutAdapter = new HealthConnectWorkoutAdapter();
    }
    return this._workoutAdapter;
  }
}

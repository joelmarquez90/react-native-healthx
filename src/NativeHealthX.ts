/**
 * Native module interface for HealthX
 */

import { NativeModules, Platform } from 'react-native';

const LINKING_ERROR =
  `The package 'react-native-healthx' doesn't seem to be linked. Make sure: \n\n` +
  Platform.select({ ios: "- You have run 'pod install'\n", default: '' }) +
  '- You rebuilt the app after installing the package\n' +
  '- You are not using Expo Go\n';

/**
 * Native module interface matching the native implementation
 */
export interface NativeHealthXInterface {
  // Availability
  isAvailable(): Promise<{
    isAvailable: boolean;
    message?: string;
    reason?: string;
  }>;

  // Permissions
  requestPermissions(permissions: {
    sleep?: { read?: boolean; write?: boolean };
    workouts?: { read?: boolean; write?: boolean };
  }): Promise<{
    sleep?: { read: boolean; write: boolean };
    workouts?: { read: boolean; write: boolean };
  }>;

  getPermissionStatus(): Promise<{
    sleep?: { read: string; write: string };
    workouts?: { read: string; write: string };
  }>;

  openHealthSettings(): Promise<boolean>;

  // Sleep (iOS)
  getSleepSamples?(options: {
    startDate: string;
    endDate?: string;
    limit?: number;
    ascending?: boolean;
  }): Promise<
    Array<{
      id: string;
      startDate: string;
      endDate: string;
      value: string;
      sourceName: string;
      sourceId: string;
    }>
  >;

  // Sleep (Android)
  getSleepSessions?(options: {
    startDate: string;
    endDate?: string;
    limit?: number;
    ascending?: boolean;
  }): Promise<
    Array<{
      id: string;
      startTime: string;
      endTime: string;
      title?: string;
      notes?: string;
      metadata: {
        id: string;
        dataOrigin: string;
        lastModifiedTime?: string;
      };
      stages: Array<{
        startTime: string;
        endTime: string;
        stage: number;
      }>;
    }>
  >;

  writeSleepSession?(options: {
    startTime: string;
    endTime: string;
    stages?: Array<{
      startTime: string;
      endTime: string;
      stage: number;
    }>;
    title?: string;
    notes?: string;
  }): Promise<string>;

  deleteSleepSession?(id: string): Promise<boolean>;

  aggregateSleep?(options: { startDate: string; endDate?: string }): Promise<{
    SLEEP_DURATION_TOTAL: number;
    dataOrigins: string[];
  }>;

  getWorkoutSamples?(options: {
    startDate: string;
    endDate?: string;
    limit?: number;
    ascending?: boolean;
  }): Promise<
    Array<{
      id: string;
      workoutType: string;
      startDate: string;
      endDate: string;
      durationSeconds: number;
      recordingMethod?: 'ACTIVE' | 'AUTOMATIC' | 'MANUAL' | 'UNKNOWN';
      deviceType?: 'WATCH';
    }>
  >;

  getWorkoutSessions?(options: {
    startDate: string;
    endDate?: string;
    limit?: number;
    ascending?: boolean;
  }): Promise<
    Array<{
      id: string;
      exerciseType: number;
      workoutType?: string;
      startTime: string;
      endTime: string;
      durationSeconds: number;
      recordingMethod?: 'ACTIVE' | 'AUTOMATIC' | 'MANUAL' | 'UNKNOWN';
      deviceType?: 'WATCH';
    }>
  >;
}

/**
 * Get the native module, throwing a helpful error if not linked
 */
function getNativeModule(): NativeHealthXInterface {
  const module = NativeModules.HealthX;

  if (!module) {
    throw new Error(LINKING_ERROR);
  }

  return module as NativeHealthXInterface;
}

/**
 * Native HealthX module
 */
export const NativeHealthX = getNativeModule();

/**
 * Check if native module is available
 */
export function isNativeModuleAvailable(): boolean {
  return NativeModules.HealthX != null;
}

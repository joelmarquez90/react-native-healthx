/**
 * Workout records exposed by HealthKit and Health Connect.
 */

import type { TimeRangeFilter } from './common';

export type WorkoutRecordingMethod =
  | 'ACTIVE'
  | 'AUTOMATIC'
  | 'MANUAL'
  | 'UNKNOWN';

/**
 * Device type reported by the health provider when it can identify a watch.
 *
 * This is intentionally narrow. A missing value means that the provider did
 * not expose explicit watch metadata; it must not be inferred from the
 * recording method or from another device field.
 */
export type WorkoutDeviceType = 'WATCH';

export interface WorkoutSession {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  durationSeconds: number;
  recordingMethod: WorkoutRecordingMethod;
  deviceType?: WorkoutDeviceType;
}

export interface GetWorkoutSessionsOptions extends TimeRangeFilter {
  limit?: number;
  ascending?: boolean;
}

export interface WorkoutModule {
  getSessions(options: GetWorkoutSessionsOptions): Promise<WorkoutSession[]>;
}

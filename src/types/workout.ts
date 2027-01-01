/**
 * Workout records exposed by HealthKit and Health Connect.
 */

import type { TimeRangeFilter } from './common';

export type WorkoutRecordingMethod =
  | 'ACTIVE'
  | 'AUTOMATIC'
  | 'MANUAL'
  | 'UNKNOWN';

export interface WorkoutSession {
  id: string;
  type: string;
  startDate: string;
  endDate: string;
  durationSeconds: number;
  recordingMethod: WorkoutRecordingMethod;
}

export interface GetWorkoutSessionsOptions extends TimeRangeFilter {
  limit?: number;
  ascending?: boolean;
}

export interface WorkoutModule {
  getSessions(options: GetWorkoutSessionsOptions): Promise<WorkoutSession[]>;
}

/**
 * Type exports for react-native-healthx
 */

// Common types
export type {
  TimeRangeFilter,
  PaginationOptions,
  DataSource,
  RecordMetadata,
  HealthRecord,
  IntervalRecord,
  AggregateGroupBy,
  Platform,
  BatchResult,
  AvailabilityStatus,
} from './common';

// Permission types
export type {
  HealthDataType,
  DataTypeAccess,
  PermissionRequest,
  PermissionResult,
  PermissionStatus,
  DataTypePermissionStatus,
  FullPermissionStatus,
} from './permissions';
export { PLATFORM_CAPABILITIES } from './permissions';

// Sleep types
export type {
  SleepStageType,
  SleepStage,
  SleepSession,
  GetSleepSessionsOptions,
  WriteSleepSessionOptions,
  AggregateSleepOptions,
  SleepAggregate,
  SleepAggregateResult,
  SleepModule,
} from './sleep';
export { SLEEP_STAGE_MAP } from './sleep';

// Workout types
export type {
  WorkoutRecordingMethod,
  WorkoutDeviceType,
  WorkoutSession,
  GetWorkoutSessionsOptions,
  WorkoutModule,
} from './workout';

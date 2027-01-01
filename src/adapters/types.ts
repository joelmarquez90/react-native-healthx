/**
 * Adapter interface types
 *
 * These interfaces define the contract that platform-specific adapters must implement
 */

import type {
  AvailabilityStatus,
  PermissionRequest,
  PermissionResult,
  FullPermissionStatus,
  SleepSession,
  GetSleepSessionsOptions,
  WriteSleepSessionOptions,
  AggregateSleepOptions,
  SleepAggregateResult,
  WorkoutModule,
} from '../types';

/**
 * Platform adapter interface for sleep data
 */
export interface SleepAdapter {
  /**
   * Get sleep sessions from the native health store
   */
  getSessions(options: GetSleepSessionsOptions): Promise<SleepSession[]>;

  /**
   * Write a sleep session to the native health store
   * @throws Error on iOS (not supported)
   */
  writeSession(options: WriteSleepSessionOptions): Promise<string>;

  /**
   * Delete a sleep session from the native health store
   * @throws Error on iOS (not supported)
   */
  deleteSession(id: string): Promise<boolean>;

  /**
   * Aggregate sleep data
   * Note: On iOS, this is calculated in JavaScript from raw samples
   */
  aggregate(options: AggregateSleepOptions): Promise<SleepAggregateResult>;
}

/**
 * Main platform adapter interface
 */
export interface PlatformAdapter {
  /**
   * Platform identifier
   */
  readonly platform: 'ios' | 'android';

  /**
   * Check if health data is available
   */
  checkAvailability(): Promise<AvailabilityStatus>;

  /**
   * Initialize the native module
   */
  initialize(): Promise<boolean>;

  /**
   * Request permissions
   */
  requestPermissions(request: PermissionRequest): Promise<PermissionResult>;

  /**
   * Get current permission status
   */
  getPermissionStatus(): Promise<FullPermissionStatus>;

  /**
   * Open health settings
   */
  openHealthSettings(): Promise<void>;

  /**
   * Get the sleep adapter
   */
  getSleepAdapter(): SleepAdapter;

  getWorkoutAdapter(): WorkoutModule;
}

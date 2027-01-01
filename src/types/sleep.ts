/**
 * Sleep-related types for react-native-healthx
 */

import type {
  IntervalRecord,
  TimeRangeFilter,
  AggregateGroupBy,
} from './common';

/**
 * Unified sleep stage types across platforms
 *
 * Mapping from native values:
 * - iOS HealthKit: INBED, ASLEEP, CORE, DEEP, REM, AWAKE, UNKNOWN
 * - Android Health Connect: UNKNOWN(0), AWAKE(1), SLEEPING(2), OUT_OF_BED(3), LIGHT(4), DEEP(5), REM(6)
 */
export type SleepStageType =
  | 'UNKNOWN'
  | 'AWAKE'
  | 'IN_BED'
  | 'SLEEPING' // Generic sleep (Android) or ASLEEP (iOS)
  | 'LIGHT' // CORE on iOS, LIGHT on Android
  | 'DEEP'
  | 'REM'
  | 'OUT_OF_BED';

/**
 * Mapping of native sleep stage values to unified types
 */
export const SLEEP_STAGE_MAP = {
  // iOS HealthKit mappings
  ios: {
    INBED: 'IN_BED',
    ASLEEP: 'SLEEPING',
    CORE: 'LIGHT', // iOS "Core" sleep maps to Light
    DEEP: 'DEEP',
    REM: 'REM',
    AWAKE: 'AWAKE',
    UNKNOWN: 'UNKNOWN',
  },
  // Android Health Connect mappings
  android: {
    0: 'UNKNOWN', // UNKNOWN
    1: 'AWAKE', // AWAKE
    2: 'SLEEPING', // SLEEPING (generic)
    3: 'OUT_OF_BED', // OUT_OF_BED
    4: 'LIGHT', // LIGHT
    5: 'DEEP', // DEEP
    6: 'REM', // REM
  },
} as const;

/**
 * A single sleep stage within a sleep session
 */
export interface SleepStage {
  /** Type of sleep stage */
  type: SleepStageType;
  /** Start time of this stage in ISO 8601 format */
  startTime: string;
  /** End time of this stage in ISO 8601 format */
  endTime: string;
  /** Duration of this stage in seconds */
  duration: number;
}

/**
 * A complete sleep session record
 */
export interface SleepSession extends IntervalRecord {
  /** Breakdown of sleep stages within this session */
  stages: SleepStage[];
  /** Optional title for the sleep session */
  title?: string;
  /** Optional notes about the sleep session */
  notes?: string;
}

/**
 * Options for querying sleep sessions
 */
export interface GetSleepSessionsOptions extends TimeRangeFilter {
  /** Maximum number of sessions to return */
  limit?: number;
  /** Sort order by start time */
  ascending?: boolean;
}

/**
 * Options for writing a sleep session
 */
export interface WriteSleepSessionOptions {
  /** Start time in ISO 8601 format */
  startTime: string;
  /** End time in ISO 8601 format */
  endTime: string;
  /** Optional sleep stages breakdown */
  stages?: Array<{
    type: SleepStageType;
    startTime: string;
    endTime: string;
  }>;
  /** Optional title */
  title?: string;
  /** Optional notes */
  notes?: string;
}

/**
 * Options for aggregating sleep data
 */
export interface AggregateSleepOptions extends TimeRangeFilter {
  /** How to group the aggregated data */
  groupBy?: AggregateGroupBy;
}

/**
 * Aggregated sleep statistics for a time period
 */
export interface SleepAggregate {
  /** Start of the aggregation period */
  periodStart: string;
  /** End of the aggregation period */
  periodEnd: string;
  /** Total sleep duration in seconds */
  totalDuration: number;
  /** Average sleep duration in seconds (when grouping multiple days) */
  averageDuration?: number;
  /** Number of sleep sessions in this period */
  sessionCount: number;
  /** Breakdown by sleep stage (total seconds per stage) */
  stageBreakdown?: {
    [K in SleepStageType]?: number;
  };
}

/**
 * Result of a sleep aggregation query
 */
export interface SleepAggregateResult {
  /** Aggregated data, one entry per group (or single entry if no grouping) */
  data: SleepAggregate[];
  /** Data sources that contributed to this aggregation */
  sources: string[];
}

/**
 * Sleep module public interface
 */
export interface SleepModule {
  /**
   * Get sleep sessions within a time range
   */
  getSessions(options: GetSleepSessionsOptions): Promise<SleepSession[]>;

  /**
   * Write a new sleep session
   * Note: Only supported on Android. iOS will throw an error.
   */
  writeSession(options: WriteSleepSessionOptions): Promise<string>;

  /**
   * Delete a sleep session by ID
   * Note: Only supported on Android. iOS will throw an error.
   */
  deleteSession(id: string): Promise<boolean>;

  /**
   * Get aggregated sleep statistics
   */
  aggregate(options: AggregateSleepOptions): Promise<SleepAggregateResult>;

  /**
   * Get the most recent sleep session
   */
  getLatestSession(): Promise<SleepSession | null>;
}

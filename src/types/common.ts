/**
 * Common types shared across all health modules
 */

/**
 * Time range filter for querying health data
 */
export interface TimeRangeFilter {
  /** Start date in ISO 8601 format */
  startDate: string;
  /** End date in ISO 8601 format */
  endDate: string;
}

/**
 * Pagination options for large datasets
 */
export interface PaginationOptions {
  /** Maximum number of records to return */
  limit?: number;
  /** Number of records to skip */
  offset?: number;
}

/**
 * Information about the data source
 */
export interface DataSource {
  /** Human-readable name of the source app */
  name: string;
  /** Bundle identifier (iOS) or package name (Android) */
  bundleId: string;
}

/**
 * Metadata attached to health records
 */
export interface RecordMetadata {
  /** Unique identifier for this record */
  id: string;
  /** Data source information */
  source: DataSource;
  /** When the record was created */
  createdAt?: string;
  /** When the record was last modified */
  modifiedAt?: string;
}

/**
 * Base interface for all health records
 */
export interface HealthRecord {
  /** Record metadata */
  metadata: RecordMetadata;
}

/**
 * Base interface for interval-based records (with start and end times)
 */
export interface IntervalRecord extends HealthRecord {
  /** Start time in ISO 8601 format */
  startTime: string;
  /** End time in ISO 8601 format */
  endTime: string;
  /** Duration in seconds */
  duration: number;
}

/**
 * Grouping options for aggregated data
 */
export type AggregateGroupBy = 'hour' | 'day' | 'week' | 'month';

/**
 * Platform information
 */
export type Platform = 'ios' | 'android';

/**
 * Result of a batch operation
 */
export interface BatchResult {
  /** Number of successfully processed records */
  successCount: number;
  /** Number of failed records */
  failureCount: number;
  /** IDs of successfully inserted/updated records */
  insertedIds?: string[];
}

/**
 * Health data availability status
 */
export interface AvailabilityStatus {
  /** Whether health data is available on this device */
  isAvailable: boolean;
  /** Reason if not available */
  reason?: 'not_supported' | 'not_installed' | 'not_authorized' | 'unknown';
  /** Human-readable message */
  message?: string;
}

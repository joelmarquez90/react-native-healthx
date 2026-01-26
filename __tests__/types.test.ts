/**
 * Type tests - ensure types are correctly exported
 */

import type {
  SleepSession,
  SleepStage,
  SleepStageType,
  SleepAggregate,
  SleepAggregateResult,
  GetSleepSessionsOptions,
  WriteSleepSessionOptions,
  AggregateSleepOptions,
  PermissionRequest,
  PermissionResult,
  PermissionStatus,
  AvailabilityStatus,
  TimeRangeFilter,
  DataSource,
  RecordMetadata,
} from '../src/types';

describe('Type Exports', () => {
  it('should export SleepSession type correctly', () => {
    const session: SleepSession = {
      metadata: {
        id: 'test-id',
        source: {
          name: 'Test Source',
          bundleId: 'com.test.app',
        },
      },
      startTime: '2024-01-15T22:00:00.000Z',
      endTime: '2024-01-16T06:00:00.000Z',
      duration: 28800,
      stages: [],
    };

    expect(session.metadata.id).toBe('test-id');
    expect(session.duration).toBe(28800);
  });

  it('should export SleepStage type correctly', () => {
    const stage: SleepStage = {
      type: 'DEEP',
      startTime: '2024-01-15T23:00:00.000Z',
      endTime: '2024-01-16T01:00:00.000Z',
      duration: 7200,
    };

    expect(stage.type).toBe('DEEP');
    expect(stage.duration).toBe(7200);
  });

  it('should export all SleepStageType values', () => {
    const validTypes: SleepStageType[] = [
      'UNKNOWN',
      'AWAKE',
      'IN_BED',
      'SLEEPING',
      'LIGHT',
      'DEEP',
      'REM',
      'OUT_OF_BED',
    ];

    validTypes.forEach((type) => {
      const stage: SleepStage = {
        type,
        startTime: '2024-01-15T22:00:00.000Z',
        endTime: '2024-01-15T23:00:00.000Z',
        duration: 3600,
      };
      expect(stage.type).toBe(type);
    });
  });

  it('should export GetSleepSessionsOptions correctly', () => {
    const options: GetSleepSessionsOptions = {
      startDate: '2024-01-01T00:00:00.000Z',
      endDate: '2024-01-31T23:59:59.999Z',
      limit: 100,
      ascending: false,
    };

    expect(options.startDate).toBeDefined();
    expect(options.limit).toBe(100);
  });

  it('should export WriteSleepSessionOptions correctly', () => {
    const options: WriteSleepSessionOptions = {
      startTime: '2024-01-15T22:00:00.000Z',
      endTime: '2024-01-16T06:00:00.000Z',
      stages: [
        {
          type: 'LIGHT',
          startTime: '2024-01-15T22:00:00.000Z',
          endTime: '2024-01-15T23:00:00.000Z',
        },
      ],
      title: 'Good sleep',
      notes: 'Slept well',
    };

    expect(options.startTime).toBeDefined();
    expect(options.stages).toHaveLength(1);
  });

  it('should export AggregateSleepOptions correctly', () => {
    const options: AggregateSleepOptions = {
      startDate: '2024-01-01T00:00:00.000Z',
      endDate: '2024-01-31T23:59:59.999Z',
      groupBy: 'day',
    };

    expect(options.groupBy).toBe('day');
  });

  it('should export SleepAggregate correctly', () => {
    const aggregate: SleepAggregate = {
      periodStart: '2024-01-15T00:00:00.000Z',
      periodEnd: '2024-01-16T00:00:00.000Z',
      totalDuration: 28800,
      averageDuration: 28800,
      sessionCount: 1,
      stageBreakdown: {
        LIGHT: 10800,
        DEEP: 7200,
        REM: 5400,
        AWAKE: 1800,
      },
    };

    expect(aggregate.totalDuration).toBe(28800);
    expect(aggregate.stageBreakdown?.DEEP).toBe(7200);
  });

  it('should export SleepAggregateResult correctly', () => {
    const result: SleepAggregateResult = {
      data: [
        {
          periodStart: '2024-01-15T00:00:00.000Z',
          periodEnd: '2024-01-16T00:00:00.000Z',
          totalDuration: 28800,
          sessionCount: 1,
        },
      ],
      sources: ['Apple Watch', 'Health'],
    };

    expect(result.data).toHaveLength(1);
    expect(result.sources).toContain('Apple Watch');
  });

  it('should export PermissionRequest correctly', () => {
    const request: PermissionRequest = {
      sleep: {
        read: true,
        write: true,
      },
    };

    expect(request.sleep?.read).toBe(true);
  });

  it('should export PermissionResult correctly', () => {
    const result: PermissionResult = {
      sleep: {
        read: true,
        write: false,
      },
    };

    expect(result.sleep?.write).toBe(false);
  });

  it('should export PermissionStatus correctly', () => {
    const statuses: PermissionStatus[] = ['granted', 'denied', 'not_determined'];

    statuses.forEach((status) => {
      expect(['granted', 'denied', 'not_determined']).toContain(status);
    });
  });

  it('should export AvailabilityStatus correctly', () => {
    const available: AvailabilityStatus = {
      isAvailable: true,
      message: 'Health data is available',
    };

    const unavailable: AvailabilityStatus = {
      isAvailable: false,
      reason: 'not_supported',
      message: 'Health data is not supported on this device',
    };

    expect(available.isAvailable).toBe(true);
    expect(unavailable.reason).toBe('not_supported');
  });

  it('should export TimeRangeFilter correctly', () => {
    const filter: TimeRangeFilter = {
      startDate: '2024-01-01T00:00:00.000Z',
      endDate: '2024-01-31T23:59:59.999Z',
    };

    expect(filter.startDate).toBeDefined();
    expect(filter.endDate).toBeDefined();
  });

  it('should export DataSource correctly', () => {
    const source: DataSource = {
      name: 'Apple Watch',
      bundleId: 'com.apple.health',
    };

    expect(source.name).toBe('Apple Watch');
  });

  it('should export RecordMetadata correctly', () => {
    const metadata: RecordMetadata = {
      id: 'record-123',
      source: {
        name: 'Test App',
        bundleId: 'com.test.app',
      },
      createdAt: '2024-01-15T10:00:00.000Z',
      modifiedAt: '2024-01-15T10:30:00.000Z',
    };

    expect(metadata.id).toBe('record-123');
    expect(metadata.source.bundleId).toBe('com.test.app');
  });
});

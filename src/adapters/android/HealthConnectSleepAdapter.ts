/**
 * Android Health Connect Sleep Adapter
 *
 * Handles sleep data operations for Android Health Connect
 */

import type {
  SleepSession,
  SleepStage,
  GetSleepSessionsOptions,
  WriteSleepSessionOptions,
  AggregateSleepOptions,
  SleepAggregateResult,
  SleepStageType,
} from '../../types';
import { SLEEP_STAGE_MAP } from '../../types';
import type { SleepAdapter } from '../types';

/**
 * Raw sleep session from Health Connect
 */
interface HealthConnectSleepSession {
  startTime: string;
  endTime: string;
  stages?: Array<{
    startTime: string;
    endTime: string;
    stage: number;
  }>;
  title?: string;
  notes?: string;
  metadata: {
    id: string;
    dataOrigin: string;
    lastModifiedTime?: string;
  };
}

/**
 * Aggregation result from Health Connect
 */
interface HealthConnectAggregateResult {
  SLEEP_DURATION_TOTAL: number; // Duration in seconds
  dataOrigins: string[];
}

export class HealthConnectSleepAdapter implements SleepAdapter {
  async getSessions(options: GetSleepSessionsOptions): Promise<SleepSession[]> {
    // TODO: Call native module
    // const result = await NativeModules.HealthXAndroid.readRecords('SleepSession', {
    //   timeRangeFilter: {
    //     operator: 'between',
    //     startTime: options.startDate,
    //     endTime: options.endDate,
    //   },
    //   pageSize: options.limit,
    //   ascendingOrder: options.ascending,
    // })

    // For now, return empty array (placeholder)
    const sessions: HealthConnectSleepSession[] = [];

    return sessions.map((session) => this._normalizeSession(session));
  }

  async writeSession(options: WriteSleepSessionOptions): Promise<string> {
    // TODO: Call native module
    // const result = await NativeModules.HealthXAndroid.insertRecords([{
    //   recordType: 'SleepSession',
    //   startTime: options.startTime,
    //   endTime: options.endTime,
    //   stages: options.stages?.map(s => ({
    //     startTime: s.startTime,
    //     endTime: s.endTime,
    //     stage: this._mapToHealthConnectStage(s.type),
    //   })),
    //   title: options.title,
    //   notes: options.notes,
    // }])
    //
    // return result.insertedIds[0]

    // Placeholder
    throw new Error('Not implemented yet');
  }

  async deleteSession(id: string): Promise<boolean> {
    // TODO: Call native module
    // await NativeModules.HealthXAndroid.deleteRecordsByUuids('SleepSession', [id])

    // Placeholder
    console.log('Deleting session:', id);
    throw new Error('Not implemented yet');
  }

  async aggregate(options: AggregateSleepOptions): Promise<SleepAggregateResult> {
    // TODO: Call native module for aggregation
    // Health Connect has native aggregation support

    if (options.groupBy) {
      return this._aggregateGrouped(options);
    }

    // Single aggregation
    // const result = await NativeModules.HealthXAndroid.aggregateRecord({
    //   recordType: 'SleepSession',
    //   timeRangeFilter: {
    //     operator: 'between',
    //     startTime: options.startDate,
    //     endTime: options.endDate,
    //   },
    // })

    // Placeholder
    const result: HealthConnectAggregateResult = {
      SLEEP_DURATION_TOTAL: 0,
      dataOrigins: [],
    };

    return {
      data: [
        {
          periodStart: options.startDate,
          periodEnd: options.endDate,
          totalDuration: result.SLEEP_DURATION_TOTAL,
          sessionCount: 0, // Not available from aggregation
        },
      ],
      sources: result.dataOrigins,
    };
  }

  /**
   * Aggregate with grouping (day, week, month)
   */
  private async _aggregateGrouped(
    options: AggregateSleepOptions
  ): Promise<SleepAggregateResult> {
    // TODO: Use Health Connect's groupByPeriod aggregation
    // const result = await NativeModules.HealthXAndroid.aggregateGroupByPeriod({
    //   recordType: 'SleepSession',
    //   timeRangeFilter: { ... },
    //   timeRangeSlicer: {
    //     period: options.groupBy === 'day' ? 'DAYS' : 'WEEKS', // etc.
    //     count: 1,
    //   },
    // })

    // Placeholder - fetch sessions and aggregate in JS
    const sessions = await this.getSessions({
      startDate: options.startDate,
      endDate: options.endDate,
    });

    // Group and aggregate
    const groups = this._groupSessionsByPeriod(sessions, options.groupBy!);
    const data = Object.entries(groups).map(([key, groupSessions]) => {
      const totalDuration = groupSessions.reduce((sum, s) => sum + s.duration, 0);
      return {
        periodStart: key,
        periodEnd: key, // TODO: Calculate proper end
        totalDuration,
        averageDuration:
          groupSessions.length > 0
            ? Math.round(totalDuration / groupSessions.length)
            : 0,
        sessionCount: groupSessions.length,
      };
    });

    return {
      data,
      sources: [...new Set(sessions.map((s) => s.metadata.source.name))],
    };
  }

  /**
   * Normalize Health Connect session to unified format
   */
  private _normalizeSession(session: HealthConnectSleepSession): SleepSession {
    const startTime = session.startTime;
    const endTime = session.endTime;
    const duration = Math.round(
      (new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000
    );

    // Convert stages
    const stages: SleepStage[] = (session.stages ?? []).map((stage) => ({
      type: this._mapHealthConnectStage(stage.stage),
      startTime: stage.startTime,
      endTime: stage.endTime,
      duration: Math.round(
        (new Date(stage.endTime).getTime() -
          new Date(stage.startTime).getTime()) /
          1000
      ),
    }));

    return {
      metadata: {
        id: session.metadata.id,
        source: {
          name: session.metadata.dataOrigin,
          bundleId: session.metadata.dataOrigin,
        },
        modifiedAt: session.metadata.lastModifiedTime,
      },
      startTime,
      endTime,
      duration,
      stages,
      title: session.title,
      notes: session.notes,
    };
  }

  /**
   * Map Health Connect stage number to unified type
   */
  private _mapHealthConnectStage(stage: number): SleepStageType {
    const mapping = SLEEP_STAGE_MAP.android as Record<number, SleepStageType>;
    return mapping[stage] ?? 'UNKNOWN';
  }

  /**
   * Map unified stage type to Health Connect number
   */
  // private _mapToHealthConnectStage(type: SleepStageType): number {
  //   const reverseMapping: Record<SleepStageType, number> = {
  //     UNKNOWN: 0,
  //     AWAKE: 1,
  //     SLEEPING: 2,
  //     OUT_OF_BED: 3,
  //     LIGHT: 4,
  //     DEEP: 5,
  //     REM: 6,
  //     IN_BED: 2, // Map to SLEEPING
  //   };
  //   return reverseMapping[type];
  // }

  /**
   * Group sessions by time period
   */
  private _groupSessionsByPeriod(
    sessions: SleepSession[],
    groupBy: 'hour' | 'day' | 'week' | 'month'
  ): Record<string, SleepSession[]> {
    const groups: Record<string, SleepSession[]> = {};

    for (const session of sessions) {
      const date = new Date(session.startTime);
      let key: string;

      switch (groupBy) {
        case 'hour':
          key = date.toISOString().slice(0, 13);
          break;
        case 'day':
          key = date.toISOString().slice(0, 10);
          break;
        case 'week':
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          key = weekStart.toISOString().slice(0, 10);
          break;
        case 'month':
          key = date.toISOString().slice(0, 7);
          break;
      }

      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(session);
    }

    return groups;
  }
}

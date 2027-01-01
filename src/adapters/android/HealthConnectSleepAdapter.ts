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
import { NativeHealthX } from '../../NativeHealthX';

/**
 * Raw sleep session from Health Connect
 */
interface HealthConnectSleepSession {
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
}

/**
 * Reverse mapping from unified stage type to Health Connect number
 */
const UNIFIED_TO_HEALTH_CONNECT_STAGE: Record<SleepStageType, number> = {
  UNKNOWN: 0,
  AWAKE: 1,
  SLEEPING: 2,
  OUT_OF_BED: 3,
  LIGHT: 4,
  DEEP: 5,
  REM: 6,
  IN_BED: 2, // Map to SLEEPING
};

export class HealthConnectSleepAdapter implements SleepAdapter {
  async getSessions(options: GetSleepSessionsOptions): Promise<SleepSession[]> {
    if (!NativeHealthX.getSleepSessions) {
      throw new Error('getSleepSessions not available on this platform');
    }

    const sessions = await NativeHealthX.getSleepSessions({
      startDate: options.startDate,
      endDate: options.endDate,
      limit: options.limit,
      ascending: options.ascending,
    });

    return sessions.map((session) =>
      this._normalizeSession(session as HealthConnectSleepSession)
    );
  }

  async writeSession(options: WriteSleepSessionOptions): Promise<string> {
    if (!NativeHealthX.writeSleepSession) {
      throw new Error('writeSleepSession not available on this platform');
    }

    // Convert unified stage types to Health Connect numbers
    const stages = options.stages?.map((stage) => ({
      startTime: stage.startTime,
      endTime: stage.endTime,
      stage: UNIFIED_TO_HEALTH_CONNECT_STAGE[stage.type],
    }));

    return NativeHealthX.writeSleepSession({
      startTime: options.startTime,
      endTime: options.endTime,
      stages,
      title: options.title,
      notes: options.notes,
    });
  }

  async deleteSession(id: string): Promise<boolean> {
    if (!NativeHealthX.deleteSleepSession) {
      throw new Error('deleteSleepSession not available on this platform');
    }

    return NativeHealthX.deleteSleepSession(id);
  }

  async aggregate(
    options: AggregateSleepOptions
  ): Promise<SleepAggregateResult> {
    if (options.groupBy) {
      // For grouped aggregation, fetch sessions and aggregate in JS
      return this._aggregateGrouped(options);
    }

    // For simple aggregation, use native implementation
    if (!NativeHealthX.aggregateSleep) {
      throw new Error('aggregateSleep not available on this platform');
    }

    const result = await NativeHealthX.aggregateSleep({
      startDate: options.startDate,
      endDate: options.endDate,
    });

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
    const sessions = await this.getSessions({
      startDate: options.startDate,
      endDate: options.endDate,
    });

    const groups = this._groupSessionsByPeriod(sessions, options.groupBy!);

    const data = Object.entries(groups).map(([key, groupSessions]) => {
      const totalDuration = groupSessions.reduce(
        (sum, s) => sum + s.duration,
        0
      );

      // Calculate stage breakdown
      const stageBreakdown: { [K in SleepStageType]?: number } = {};
      for (const session of groupSessions) {
        for (const stage of session.stages) {
          stageBreakdown[stage.type] =
            (stageBreakdown[stage.type] ?? 0) + stage.duration;
        }
      }

      return {
        periodStart: key,
        periodEnd: key, // TODO: Calculate proper end
        totalDuration,
        averageDuration:
          groupSessions.length > 0
            ? Math.round(totalDuration / groupSessions.length)
            : 0,
        sessionCount: groupSessions.length,
        stageBreakdown,
      };
    });

    // Sort by period start
    data.sort(
      (a, b) =>
        new Date(a.periodStart).getTime() - new Date(b.periodStart).getTime()
    );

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
        case 'week': {
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          key = weekStart.toISOString().slice(0, 10);
          break;
        }
        case 'month':
          key = date.toISOString().slice(0, 7);
          break;
      }

      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key]!.push(session);
    }

    return groups;
  }
}

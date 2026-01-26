/**
 * iOS HealthKit Sleep Adapter
 *
 * Handles sleep data operations for iOS HealthKit
 */

import type {
  SleepSession,
  SleepStage,
  GetSleepSessionsOptions,
  WriteSleepSessionOptions,
  AggregateSleepOptions,
  SleepAggregateResult,
  SleepAggregate,
  SleepStageType,
} from '../../types';
import { SLEEP_STAGE_MAP } from '../../types';
import type { SleepAdapter } from '../types';
import { NativeHealthX } from '../../NativeHealthX';

/**
 * Raw sleep sample from HealthKit
 */
interface HealthKitSleepSample {
  id: string;
  startDate: string;
  endDate: string;
  value: string;
  sourceName: string;
  sourceId: string;
}

export class HealthKitSleepAdapter implements SleepAdapter {
  async getSessions(options: GetSleepSessionsOptions): Promise<SleepSession[]> {
    if (!NativeHealthX.getSleepSamples) {
      throw new Error('getSleepSamples not available on this platform');
    }

    const samples = await NativeHealthX.getSleepSamples({
      startDate: options.startDate,
      endDate: options.endDate,
      limit: options.limit,
      ascending: options.ascending,
    });

    return this._normalizeSleepSamples(samples);
  }

  async writeSession(_options: WriteSleepSessionOptions): Promise<string> {
    throw new Error(
      'Writing sleep data is not supported on iOS. ' +
        'HealthKit does not allow third-party apps to write sleep analysis data.'
    );
  }

  async deleteSession(_id: string): Promise<boolean> {
    throw new Error(
      'Deleting sleep data is not supported on iOS. ' +
        'HealthKit does not allow third-party apps to delete sleep analysis data.'
    );
  }

  async aggregate(
    options: AggregateSleepOptions
  ): Promise<SleepAggregateResult> {
    // On iOS, we need to fetch all samples and aggregate in JavaScript
    const sessions = await this.getSessions({
      startDate: options.startDate,
      endDate: options.endDate,
    });

    return this._aggregateSessions(sessions, options);
  }

  /**
   * Normalize HealthKit sleep samples into unified SleepSession format
   *
   * HealthKit returns individual samples for each sleep stage.
   * We need to group these into sessions (typically one per night).
   */
  private _normalizeSleepSamples(
    samples: HealthKitSleepSample[]
  ): SleepSession[] {
    if (samples.length === 0) {
      return [];
    }

    // Sort samples by start time
    const sorted = [...samples].sort(
      (a, b) =>
        new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
    );

    // Group samples into sessions (samples within 30 min gap are same session)
    const sessions: SleepSession[] = [];
    let currentSession: HealthKitSleepSample[] = [];

    for (const sample of sorted) {
      if (currentSession.length === 0) {
        currentSession.push(sample);
        continue;
      }

      const lastSample = currentSession[currentSession.length - 1];
      const lastEnd = new Date(lastSample!.endDate).getTime();
      const currentStart = new Date(sample.startDate).getTime();
      const gapMinutes = (currentStart - lastEnd) / (1000 * 60);

      // If gap is more than 30 minutes, start a new session
      if (gapMinutes > 30) {
        sessions.push(this._createSessionFromSamples(currentSession));
        currentSession = [sample];
      } else {
        currentSession.push(sample);
      }
    }

    // Don't forget the last session
    if (currentSession.length > 0) {
      sessions.push(this._createSessionFromSamples(currentSession));
    }

    return sessions;
  }

  /**
   * Create a SleepSession from a group of HealthKit samples
   */
  private _createSessionFromSamples(
    samples: HealthKitSleepSample[]
  ): SleepSession {
    const first = samples[0]!;
    const last = samples[samples.length - 1]!;

    const startTime = first.startDate;
    const endTime = last.endDate;
    const duration = Math.round(
      (new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000
    );

    // Convert samples to stages
    const stages: SleepStage[] = samples.map((sample) => ({
      type: this._mapHealthKitStage(sample.value),
      startTime: sample.startDate,
      endTime: sample.endDate,
      duration: Math.round(
        (new Date(sample.endDate).getTime() -
          new Date(sample.startDate).getTime()) /
          1000
      ),
    }));

    return {
      metadata: {
        id: first.id,
        source: {
          name: first.sourceName,
          bundleId: first.sourceId,
        },
      },
      startTime,
      endTime,
      duration,
      stages,
    };
  }

  /**
   * Map HealthKit sleep stage value to unified type
   */
  private _mapHealthKitStage(value: string): SleepStageType {
    const mapping = SLEEP_STAGE_MAP.ios as Record<string, SleepStageType>;
    return mapping[value] ?? 'UNKNOWN';
  }

  /**
   * Aggregate sleep sessions into statistics
   */
  private _aggregateSessions(
    sessions: SleepSession[],
    options: AggregateSleepOptions
  ): SleepAggregateResult {
    if (!options.groupBy) {
      // Single aggregation for entire period
      const aggregate = this._aggregateSessionGroup(
        sessions,
        options.startDate,
        options.endDate
      );
      return {
        data: [aggregate],
        sources: [...new Set(sessions.map((s) => s.metadata.source.name))],
      };
    }

    // Group sessions by period
    const groups = this._groupSessionsByPeriod(sessions, options.groupBy);
    const data: SleepAggregate[] = [];

    for (const [periodKey, periodSessions] of Object.entries(groups)) {
      const [start, end] = this._getPeriodBounds(periodKey, options.groupBy);
      data.push(this._aggregateSessionGroup(periodSessions, start, end));
    }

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
   * Aggregate a group of sessions into a single SleepAggregate
   */
  private _aggregateSessionGroup(
    sessions: SleepSession[],
    periodStart: string,
    periodEnd: string
  ): SleepAggregate {
    const totalDuration = sessions.reduce((sum, s) => sum + s.duration, 0);

    // Calculate stage breakdown
    const stageBreakdown: { [K in SleepStageType]?: number } = {};
    for (const session of sessions) {
      for (const stage of session.stages) {
        stageBreakdown[stage.type] =
          (stageBreakdown[stage.type] ?? 0) + stage.duration;
      }
    }

    return {
      periodStart,
      periodEnd,
      totalDuration,
      averageDuration:
        sessions.length > 0 ? Math.round(totalDuration / sessions.length) : 0,
      sessionCount: sessions.length,
      stageBreakdown,
    };
  }

  /**
   * Group sessions by time period (day, week, month)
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
          key = `${date.toISOString().slice(0, 13)}`;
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

  /**
   * Get the start and end bounds for a period key
   */
  private _getPeriodBounds(
    periodKey: string,
    groupBy: 'hour' | 'day' | 'week' | 'month'
  ): [string, string] {
    const date = new Date(periodKey);

    switch (groupBy) {
      case 'hour': {
        const end = new Date(date);
        end.setHours(end.getHours() + 1);
        return [date.toISOString(), end.toISOString()];
      }
      case 'day': {
        const end = new Date(date);
        end.setDate(end.getDate() + 1);
        return [date.toISOString(), end.toISOString()];
      }
      case 'week': {
        const end = new Date(date);
        end.setDate(end.getDate() + 7);
        return [date.toISOString(), end.toISOString()];
      }
      case 'month': {
        const end = new Date(date);
        end.setMonth(end.getMonth() + 1);
        return [date.toISOString(), end.toISOString()];
      }
    }
  }
}

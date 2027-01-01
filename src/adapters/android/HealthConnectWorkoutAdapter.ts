import type {
  GetWorkoutSessionsOptions,
  WorkoutModule,
  WorkoutSession,
} from '../../types';
import { NativeHealthX } from '../../NativeHealthX';

interface NativeWorkoutSession {
  id: string;
  exerciseType: number;
  workoutType?: string;
  startTime: string;
  endTime: string;
  durationSeconds: number;
  recordingMethod?: WorkoutSession['recordingMethod'];
  deviceType?: 'WATCH';
}

export class HealthConnectWorkoutAdapter implements WorkoutModule {
  async getSessions(
    options: GetWorkoutSessionsOptions
  ): Promise<WorkoutSession[]> {
    if (!NativeHealthX.getWorkoutSessions) {
      throw new Error('getWorkoutSessions not available on this platform');
    }

    const sessions = await NativeHealthX.getWorkoutSessions({
      startDate: options.startDate,
      endDate: options.endDate,
      limit: options.limit,
      ascending: options.ascending,
    });

    return sessions.map((session: NativeWorkoutSession) => {
      const recordingMethod = session.recordingMethod ?? 'UNKNOWN';

      return {
        id: session.id,
        // Native code normalizes known Health Connect constants. Keep an
        // explicit fallback for records introduced by newer providers.
        type: session.workoutType ?? `EXERCISE_${session.exerciseType}`,
        startDate: session.startTime,
        endDate: session.endTime,
        durationSeconds: session.durationSeconds,
        recordingMethod,
        ...(recordingMethod !== 'MANUAL' && session.deviceType === 'WATCH'
          ? { deviceType: 'WATCH' as const }
          : {}),
      };
    });
  }
}

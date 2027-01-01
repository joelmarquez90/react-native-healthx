import type {
  GetWorkoutSessionsOptions,
  WorkoutModule,
  WorkoutRecordingMethod,
  WorkoutSession,
} from '../../types';
import { NativeHealthX } from '../../NativeHealthX';

interface NativeWorkoutSession {
  id: string;
  workoutType: string;
  startDate: string;
  endDate: string;
  durationSeconds: number;
  recordingMethod?: WorkoutRecordingMethod;
}

export class HealthKitWorkoutAdapter implements WorkoutModule {
  async getSessions(
    options: GetWorkoutSessionsOptions
  ): Promise<WorkoutSession[]> {
    if (!NativeHealthX.getWorkoutSamples) {
      throw new Error('getWorkoutSamples not available on this platform');
    }

    const samples = await NativeHealthX.getWorkoutSamples({
      startDate: options.startDate,
      endDate: options.endDate,
      limit: options.limit,
      ascending: options.ascending,
    });

    return samples.map((sample: NativeWorkoutSession) => ({
      id: sample.id,
      type: sample.workoutType,
      startDate: sample.startDate,
      endDate: sample.endDate,
      durationSeconds: sample.durationSeconds,
      recordingMethod: sample.recordingMethod ?? 'UNKNOWN',
    }));
  }
}

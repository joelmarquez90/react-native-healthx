import type {
  GetWorkoutSessionsOptions,
  WorkoutDeviceType,
  WorkoutRecordingMethod,
  WorkoutSession,
} from '../src/types';

describe('Workout types', () => {
  it('describes a normalized workout session', () => {
    const options: GetWorkoutSessionsOptions = {
      startDate: '2027-01-01T00:00:00.000Z',
      endDate: '2027-01-02T00:00:00.000Z',
      limit: 25,
      ascending: true,
    };
    const recordingMethod: WorkoutRecordingMethod = 'ACTIVE';
    const deviceType: WorkoutDeviceType = 'WATCH';
    const session: WorkoutSession = {
      id: 'workout-1',
      type: 'RUGBY',
      startDate: options.startDate,
      endDate: options.endDate,
      durationSeconds: 3600,
      recordingMethod,
      deviceType,
    };

    expect(session.type).toBe('RUGBY');
    expect(session.durationSeconds).toBe(3600);
    expect(session.recordingMethod).toBe('ACTIVE');
    expect(session.deviceType).toBe('WATCH');
  });
});

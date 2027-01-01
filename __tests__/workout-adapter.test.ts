import { HealthConnectAdapter } from '../src/adapters/android/HealthConnectAdapter';
import { HealthKitAdapter } from '../src/adapters/ios/HealthKitAdapter';
import { NativeHealthX } from '../src/NativeHealthX';

jest.mock('../src/NativeHealthX', () => ({
  NativeHealthX: {
    requestPermissions: jest.fn(),
    getWorkoutSessions: jest.fn(),
    getWorkoutSamples: jest.fn(),
  },
}));

const native = NativeHealthX as unknown as {
  requestPermissions: jest.Mock;
  getWorkoutSessions: jest.Mock;
  getWorkoutSamples: jest.Mock;
};

describe('Health Connect workout adapter', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requests only workout read access and never requests workout writes', async () => {
    native.requestPermissions.mockResolvedValue({
      workouts: { read: true, write: false },
    });
    const adapter = new HealthConnectAdapter();

    const result = await adapter.requestPermissions({
      workouts: { read: true, write: true },
    });

    expect(native.requestPermissions).toHaveBeenCalledWith({
      workouts: { read: true },
    });
    expect(result.workouts).toEqual({ read: true, write: false });
  });

  it('normalizes a Health Connect exercise session', async () => {
    native.getWorkoutSessions.mockResolvedValue([
      {
        id: 'exercise-1',
        exerciseType: 55,
        workoutType: 'RUGBY',
        startTime: '2027-01-01T20:00:00.000Z',
        endTime: '2027-01-01T21:30:00.000Z',
        durationSeconds: 5400,
        recordingMethod: 'ACTIVE',
      },
    ]);
    const adapter = new HealthConnectAdapter();

    const sessions = await adapter.getWorkoutAdapter().getSessions({
      startDate: '2027-01-01T00:00:00.000Z',
      endDate: '2027-01-02T00:00:00.000Z',
    });

    expect(sessions).toEqual([
      {
        id: 'exercise-1',
        type: 'RUGBY',
        startDate: '2027-01-01T20:00:00.000Z',
        endDate: '2027-01-01T21:30:00.000Z',
        durationSeconds: 5400,
        recordingMethod: 'ACTIVE',
      },
    ]);
  });

  it('propagates an explicitly identified Health Connect watch', async () => {
    native.getWorkoutSessions.mockResolvedValue([
      {
        id: 'exercise-watch',
        exerciseType: 55,
        workoutType: 'RUGBY',
        startTime: '2027-01-01T20:00:00.000Z',
        endTime: '2027-01-01T21:30:00.000Z',
        durationSeconds: 5400,
        recordingMethod: 'ACTIVE',
        deviceType: 'WATCH',
      },
    ]);
    const adapter = new HealthConnectAdapter();

    const sessions = await adapter.getWorkoutAdapter().getSessions({
      startDate: '2027-01-01T00:00:00.000Z',
      endDate: '2027-01-02T00:00:00.000Z',
    });

    expect(sessions[0]?.deviceType).toBe('WATCH');
  });

  it('does not attribute a manually entered Health Connect record as a watch', async () => {
    native.getWorkoutSessions.mockResolvedValue([
      {
        id: 'exercise-manual',
        exerciseType: 55,
        workoutType: 'RUGBY',
        startTime: '2027-01-01T20:00:00.000Z',
        endTime: '2027-01-01T21:30:00.000Z',
        durationSeconds: 5400,
        recordingMethod: 'MANUAL',
        deviceType: 'WATCH',
      },
    ]);
    const adapter = new HealthConnectAdapter();

    const sessions = await adapter.getWorkoutAdapter().getSessions({
      startDate: '2027-01-01T00:00:00.000Z',
      endDate: '2027-01-02T00:00:00.000Z',
    });

    expect(sessions[0]).not.toHaveProperty('deviceType');
    expect(sessions[0]?.recordingMethod).toBe('MANUAL');
  });

  it('propagates an explicitly identified HealthKit watch', async () => {
    native.getWorkoutSamples.mockResolvedValue([
      {
        id: 'sample-watch',
        workoutType: 'RUGBY',
        startDate: '2027-01-01T20:00:00.000Z',
        endDate: '2027-01-01T21:30:00.000Z',
        durationSeconds: 5400,
        recordingMethod: 'ACTIVE',
        deviceType: 'WATCH',
      },
    ]);
    const adapter = new HealthKitAdapter();

    const sessions = await adapter.getWorkoutAdapter().getSessions({
      startDate: '2027-01-01T00:00:00.000Z',
      endDate: '2027-01-02T00:00:00.000Z',
    });

    expect(sessions[0]?.deviceType).toBe('WATCH');
  });

  it('does not attribute a manually entered HealthKit record as a watch', async () => {
    native.getWorkoutSamples.mockResolvedValue([
      {
        id: 'sample-manual',
        workoutType: 'RUGBY',
        startDate: '2027-01-01T20:00:00.000Z',
        endDate: '2027-01-01T21:30:00.000Z',
        durationSeconds: 5400,
        recordingMethod: 'MANUAL',
        deviceType: 'WATCH',
      },
    ]);
    const adapter = new HealthKitAdapter();

    const sessions = await adapter.getWorkoutAdapter().getSessions({
      startDate: '2027-01-01T00:00:00.000Z',
      endDate: '2027-01-02T00:00:00.000Z',
    });

    expect(sessions[0]).not.toHaveProperty('deviceType');
    expect(sessions[0]?.recordingMethod).toBe('MANUAL');
  });
});

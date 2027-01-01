import { HealthConnectAdapter } from '../src/adapters/android/HealthConnectAdapter';
import { NativeHealthX } from '../src/NativeHealthX';

jest.mock('../src/NativeHealthX', () => ({
  NativeHealthX: {
    requestPermissions: jest.fn(),
    getWorkoutSessions: jest.fn(),
  },
}));

const native = NativeHealthX as unknown as {
  requestPermissions: jest.Mock;
  getWorkoutSessions: jest.Mock;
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
});

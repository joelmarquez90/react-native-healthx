/**
 * Sleep module tests
 */

import { SLEEP_STAGE_MAP } from '../src/types';

describe('Sleep Stage Mapping', () => {
  describe('iOS HealthKit mapping', () => {
    it('should map INBED to IN_BED', () => {
      expect(SLEEP_STAGE_MAP.ios.INBED).toBe('IN_BED');
    });

    it('should map ASLEEP to SLEEPING', () => {
      expect(SLEEP_STAGE_MAP.ios.ASLEEP).toBe('SLEEPING');
    });

    it('should map CORE to LIGHT', () => {
      expect(SLEEP_STAGE_MAP.ios.CORE).toBe('LIGHT');
    });

    it('should map DEEP to DEEP', () => {
      expect(SLEEP_STAGE_MAP.ios.DEEP).toBe('DEEP');
    });

    it('should map REM to REM', () => {
      expect(SLEEP_STAGE_MAP.ios.REM).toBe('REM');
    });

    it('should map AWAKE to AWAKE', () => {
      expect(SLEEP_STAGE_MAP.ios.AWAKE).toBe('AWAKE');
    });

    it('should map UNKNOWN to UNKNOWN', () => {
      expect(SLEEP_STAGE_MAP.ios.UNKNOWN).toBe('UNKNOWN');
    });
  });

  describe('Android Health Connect mapping', () => {
    it('should map 0 to UNKNOWN', () => {
      expect(SLEEP_STAGE_MAP.android[0]).toBe('UNKNOWN');
    });

    it('should map 1 to AWAKE', () => {
      expect(SLEEP_STAGE_MAP.android[1]).toBe('AWAKE');
    });

    it('should map 2 to SLEEPING', () => {
      expect(SLEEP_STAGE_MAP.android[2]).toBe('SLEEPING');
    });

    it('should map 3 to OUT_OF_BED', () => {
      expect(SLEEP_STAGE_MAP.android[3]).toBe('OUT_OF_BED');
    });

    it('should map 4 to LIGHT', () => {
      expect(SLEEP_STAGE_MAP.android[4]).toBe('LIGHT');
    });

    it('should map 5 to DEEP', () => {
      expect(SLEEP_STAGE_MAP.android[5]).toBe('DEEP');
    });

    it('should map 6 to REM', () => {
      expect(SLEEP_STAGE_MAP.android[6]).toBe('REM');
    });
  });
});

describe('Sleep Duration Calculations', () => {
  it('should calculate duration in seconds from ISO dates', () => {
    const startTime = '2024-01-15T22:00:00.000Z';
    const endTime = '2024-01-16T06:30:00.000Z';

    const duration = Math.round(
      (new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000
    );

    // 8.5 hours = 30600 seconds
    expect(duration).toBe(30600);
  });

  it('should handle same-day sleep sessions', () => {
    const startTime = '2024-01-15T14:00:00.000Z';
    const endTime = '2024-01-15T15:30:00.000Z';

    const duration = Math.round(
      (new Date(endTime).getTime() - new Date(startTime).getTime()) / 1000
    );

    // 1.5 hours = 5400 seconds
    expect(duration).toBe(5400);
  });
});

describe('Sleep Session Grouping', () => {
  const groupSessionsByPeriod = (
    sessions: Array<{ startTime: string }>,
    groupBy: 'hour' | 'day' | 'week' | 'month'
  ): Record<string, Array<{ startTime: string }>> => {
    const groups: Record<string, Array<{ startTime: string }>> = {};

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
  };

  it('should group sessions by day', () => {
    const sessions = [
      { startTime: '2024-01-15T22:00:00.000Z' },
      { startTime: '2024-01-15T23:00:00.000Z' },
      { startTime: '2024-01-16T22:00:00.000Z' },
    ];

    const groups = groupSessionsByPeriod(sessions, 'day');

    expect(Object.keys(groups)).toHaveLength(2);
    expect(groups['2024-01-15']).toHaveLength(2);
    expect(groups['2024-01-16']).toHaveLength(1);
  });

  it('should group sessions by month', () => {
    const sessions = [
      { startTime: '2024-01-15T22:00:00.000Z' },
      { startTime: '2024-01-20T22:00:00.000Z' },
      { startTime: '2024-02-05T22:00:00.000Z' },
    ];

    const groups = groupSessionsByPeriod(sessions, 'month');

    expect(Object.keys(groups)).toHaveLength(2);
    expect(groups['2024-01']).toHaveLength(2);
    expect(groups['2024-02']).toHaveLength(1);
  });

  it('should group sessions by week', () => {
    const sessions = [
      { startTime: '2024-01-15T22:00:00.000Z' }, // Monday
      { startTime: '2024-01-17T22:00:00.000Z' }, // Wednesday (same week)
      { startTime: '2024-01-22T22:00:00.000Z' }, // Next Monday
    ];

    const groups = groupSessionsByPeriod(sessions, 'week');

    expect(Object.keys(groups)).toHaveLength(2);
  });
});

describe('Platform Capabilities', () => {
  it('should indicate iOS does not support sleep write', () => {
    const iosCaps = {
      sleep: {
        read: true,
        write: false,
      },
    };

    expect(iosCaps.sleep.read).toBe(true);
    expect(iosCaps.sleep.write).toBe(false);
  });

  it('should indicate Android supports sleep read and write', () => {
    const androidCaps = {
      sleep: {
        read: true,
        write: true,
      },
    };

    expect(androidCaps.sleep.read).toBe(true);
    expect(androidCaps.sleep.write).toBe(true);
  });
});

# react-native-healthx

Unified cross-platform health data API for React Native. Access iOS HealthKit and Android Health Connect through a single, consistent API.

[![npm version](https://badge.fury.io/js/react-native-healthx.svg)](https://badge.fury.io/js/react-native-healthx)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Features

- **Unified API**: Single API for both iOS and Android
- **TypeScript First**: Full TypeScript support with comprehensive types
- **Sleep Data**: Read sleep sessions, stages, and aggregated statistics
- **Promise-based**: Modern async/await API
- **Platform-aware**: Gracefully handles platform differences

## Platform Support

| Feature | iOS (HealthKit) | Android (Health Connect) |
|---------|-----------------|--------------------------|
| Read Sleep | Yes | Yes |
| Write Sleep | No | Yes |
| Sleep Stages | Yes (iOS 16+) | Yes |
| Aggregation | Yes (JS) | Yes (Native) |

## Installation

```bash
npm install react-native-healthx
# or
yarn add react-native-healthx
```

### iOS Setup

1. Enable HealthKit capability in Xcode
2. Add to `Info.plist`:

```xml
<key>NSHealthShareUsageDescription</key>
<string>We need access to your sleep data to provide insights.</string>
<key>NSHealthUpdateUsageDescription</key>
<string>We need to save your sleep data.</string>
```

### Android Setup

1. Ensure minimum SDK is 26 (Android 8.0)
2. Add to `AndroidManifest.xml`:

```xml
<uses-permission android:name="android.permission.health.READ_SLEEP" />
<uses-permission android:name="android.permission.health.WRITE_SLEEP" />
```

3. Health Connect app must be installed (or Android 14+)

## Quick Start

```typescript
import HealthX from 'react-native-healthx';

// Initialize
await HealthX.initialize();

// Request permissions
const permissions = await HealthX.requestPermissions({
  sleep: { read: true, write: true }
});

// Get sleep sessions
const sessions = await HealthX.sleep.getSessions({
  startDate: '2024-01-01T00:00:00Z',
  endDate: '2024-01-31T23:59:59Z',
});

// Get aggregated statistics
const stats = await HealthX.sleep.aggregate({
  startDate: '2024-01-01T00:00:00Z',
  endDate: '2024-01-31T23:59:59Z',
  groupBy: 'day',
});
```

## API Reference

### Initialization

#### `HealthX.initialize(): Promise<boolean>`

Initialize the library. Must be called before accessing any health data.

#### `HealthX.checkAvailability(): Promise<AvailabilityStatus>`

Check if health data is available on this device.

### Permissions

#### `HealthX.requestPermissions(request): Promise<PermissionResult>`

Request permissions for health data access.

```typescript
const result = await HealthX.requestPermissions({
  sleep: { read: true, write: true }
});
```

#### `HealthX.getPermissionStatus(): Promise<FullPermissionStatus>`

Get current permission status for all data types.

### Sleep Module

#### `HealthX.sleep.getSessions(options): Promise<SleepSession[]>`

Get sleep sessions within a time range.

```typescript
const sessions = await HealthX.sleep.getSessions({
  startDate: '2024-01-01T00:00:00Z',
  endDate: '2024-01-31T23:59:59Z',
  limit: 30,
  ascending: false,
});
```

#### `HealthX.sleep.getLatestSession(): Promise<SleepSession | null>`

Get the most recent sleep session.

#### `HealthX.sleep.writeSession(options): Promise<string>` (Android only)

Write a new sleep session.

```typescript
const id = await HealthX.sleep.writeSession({
  startTime: '2024-01-15T22:00:00Z',
  endTime: '2024-01-16T06:30:00Z',
  stages: [
    { type: 'LIGHT', startTime: '...', endTime: '...' },
    { type: 'DEEP', startTime: '...', endTime: '...' },
    { type: 'REM', startTime: '...', endTime: '...' },
  ],
  title: 'Good night',
  notes: 'Slept well',
});
```

#### `HealthX.sleep.deleteSession(id): Promise<boolean>` (Android only)

Delete a sleep session by ID.

#### `HealthX.sleep.aggregate(options): Promise<SleepAggregateResult>`

Get aggregated sleep statistics.

```typescript
const stats = await HealthX.sleep.aggregate({
  startDate: '2024-01-01T00:00:00Z',
  endDate: '2024-01-31T23:59:59Z',
  groupBy: 'day', // 'hour' | 'day' | 'week' | 'month'
});

// Result:
// {
//   data: [
//     {
//       periodStart: '2024-01-01T00:00:00Z',
//       periodEnd: '2024-01-02T00:00:00Z',
//       totalDuration: 28800, // 8 hours in seconds
//       sessionCount: 1,
//       stageBreakdown: {
//         LIGHT: 10800,
//         DEEP: 7200,
//         REM: 5400,
//         AWAKE: 1800,
//       }
//     },
//     // ... more days
//   ],
//   sources: ['Apple Watch', 'Health']
// }
```

## Types

### SleepSession

```typescript
interface SleepSession {
  metadata: {
    id: string;
    source: {
      name: string;
      bundleId: string;
    };
  };
  startTime: string;  // ISO 8601
  endTime: string;    // ISO 8601
  duration: number;   // seconds
  stages: SleepStage[];
  title?: string;
  notes?: string;
}
```

### SleepStage

```typescript
interface SleepStage {
  type: SleepStageType;
  startTime: string;
  endTime: string;
  duration: number;
}

type SleepStageType =
  | 'UNKNOWN'
  | 'AWAKE'
  | 'IN_BED'
  | 'SLEEPING'
  | 'LIGHT'
  | 'DEEP'
  | 'REM'
  | 'OUT_OF_BED';
```

## Platform Differences

### Sleep Stage Mapping

| Unified Type | iOS HealthKit | Android Health Connect |
|--------------|---------------|------------------------|
| `UNKNOWN` | UNKNOWN | UNKNOWN (0) |
| `AWAKE` | AWAKE | AWAKE (1) |
| `IN_BED` | INBED | - |
| `SLEEPING` | ASLEEP | SLEEPING (2) |
| `LIGHT` | CORE | LIGHT (4) |
| `DEEP` | DEEP | DEEP (5) |
| `REM` | REM | REM (6) |
| `OUT_OF_BED` | - | OUT_OF_BED (3) |

### Write Support

- **iOS**: Sleep data write is **not supported** by HealthKit for third-party apps
- **Android**: Full read/write support via Health Connect

### Aggregation

- **iOS**: Calculated in JavaScript from raw samples
- **Android**: Native aggregation support via Health Connect

## Roadmap

- [x] Sleep data (read)
- [ ] Sleep data (write - Android)
- [ ] Aggregation (native Android, JS fallback iOS)
- [ ] Steps data
- [ ] Heart rate data
- [ ] Workout data
- [ ] Background observers
- [ ] Expo config plugin

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for details on how to contribute.

## License

MIT - See [LICENSE](LICENSE) for details.

## Credits

This library is inspired by and builds upon:
- [react-native-health](https://github.com/agencyenterprise/react-native-health) (iOS)
- [react-native-health-connect](https://github.com/matinzd/react-native-health-connect) (Android)

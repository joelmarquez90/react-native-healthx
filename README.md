# react-native-healthx

`react-native-healthx` provides one typed API for reading user-selected health and fitness data from Apple HealthKit and Android Health Connect. It supports Expo development builds and React Native applications with native projects.

[![npm version](https://badge.fury.io/js/react-native-healthx.svg)](https://www.npmjs.com/package/react-native-healthx)
[![CI](https://github.com/joelmarquez90/react-native-healthx/actions/workflows/ci.yml/badge.svg)](https://github.com/joelmarquez90/react-native-healthx/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

## Supported data

| Data | iOS HealthKit | Android Health Connect |
| --- | --- | --- |
| Sleep sessions and stages | Read | Read and write |
| Workout sessions | Read | Read |
| Sleep aggregation | JavaScript | Native records with a JavaScript fallback |

Workout reads return a normalized `type`, ISO 8601 start and end dates, duration in seconds, a recording method, and (when the provider explicitly identifies a watch) `deviceType: 'WATCH'`. HealthX does not upload data or grant access to a club. The host app decides what the user shares.

## Requirements

- Expo SDK 58 with React Native 0.88, or a compatible React Native application.
- Node.js 22.22 or newer for library development.
- A development build or a native React Native app. Expo Go cannot load HealthX native code.
- HealthKit enabled on the iOS App ID when using iOS.
- Health Connect installed on Android devices that do not include it in the system image.

## Installation

Published releases can be installed with npm.

```bash
npx expo install react-native-healthx
```

To test a specific source revision, pin the commit rather than a moving branch.

```bash
npm install github:joelmarquez90/react-native-healthx#<commit-sha>
```

The package keeps a TypeScript React Native entry point and a plain JavaScript Expo config plugin. A GitHub install can therefore be resolved by Metro and Expo prebuild before a package build runs. Published npm releases include the Bob build output.

## Expo configuration

Declare only the Health Connect permissions that the app actually reads or writes. The default is an empty list. Narrow permissions make the platform consent screen easier to understand and avoid declaring unrelated data types.

```json
{
  "expo": {
    "plugins": [
      [
        "react-native-healthx",
        {
          "healthPermissions": ["READ_SLEEP", "READ_EXERCISE"],
          "NSHealthShareUsageDescription": "This app reads the sleep and workout data you choose to share.",
          "enableBackgroundDelivery": false
        }
      ]
    ]
  }
}
```

Health Connect requires Android 9 or newer. For Expo hosts supporting Android 7 or 8 the plugin limits the manifest SDK override to the Health Connect client. The native package registers only an availability check on those devices, so initialization returns false. Other app features remain available.

The plugin adds the HealthKit entitlement, the iOS purpose string, the selected Android Health Connect permissions, and the Health Connect package query. It does not add `UIRequiredDeviceCapabilities`, so installing an app does not require HealthKit on every device. It does not add an Android activity or alias. The host app owns its Health Connect privacy rationale and activity configuration.

Set `enableBackgroundDelivery` only when the app implements HealthKit observer queries and has enabled the corresponding capability in the Apple Developer account. HealthX workout polling is foreground and explicit.

After changing native configuration, regenerate and rebuild the native app.

```bash
npx expo prebuild --clean
npx expo run:ios
npx expo run:android
```

For a bare React Native app, enable HealthKit in Xcode, add the purpose strings to `Info.plist`, declare the selected Health Connect permissions in `AndroidManifest.xml`, and run CocoaPods. The native library defaults to Android API 26.

## Quick start

```ts
import HealthX from 'react-native-healthx'

const available = await HealthX.checkAvailability()
if (!available.isAvailable) return

await HealthX.initialize()

await HealthX.requestPermissions({
  workouts: { read: true },
})

const workouts = await HealthX.workouts.getSessions({
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: new Date().toISOString(),
  limit: 50,
  ascending: false,
})
```

`initialize()` must run before accessing a module. Request only the data types that are visible in the current screen. HealthKit intentionally does not disclose read authorization status. A successful authorization request means that the system sheet completed. The returned workout list is the source of truth for visible read access.

## Sleep

```ts
await HealthX.requestPermissions({
  sleep: { read: true },
})

const sessions = await HealthX.sleep.getSessions({
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: new Date().toISOString(),
})

const aggregate = await HealthX.sleep.aggregate({
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: new Date().toISOString(),
  groupBy: 'day',
})
```

Sleep writes and deletes are supported by Health Connect. HealthKit sleep analysis is read-only through this package.

## Workout result

```ts
type WorkoutRecordingMethod = 'ACTIVE' | 'AUTOMATIC' | 'MANUAL' | 'UNKNOWN'
type WorkoutDeviceType = 'WATCH'

type WorkoutSession = {
  id: string
  type: string
  startDate: string
  endDate: string
  durationSeconds: number
  recordingMethod: WorkoutRecordingMethod
  deviceType?: WorkoutDeviceType
}
```

HealthKit uses workout metadata where available. Health Connect uses record metadata and reports `UNKNOWN` when the platform cannot identify how the record was entered. An imported record is evidence of a recorded activity. It is not proof of presence at a particular venue.

`deviceType` is omitted unless HealthKit reports a source revision product type beginning with `Watch`, or Health Connect reports `Metadata.device.type` as `Device.TYPE_WATCH`. The library never derives it from an active or automatic recording method, a generic device, or a device model/identifier. Manual entry always takes priority and is never labeled as a watch. Missing `deviceType` means only that the provider did not expose explicit watch metadata.

## Example app

The example app targets Expo SDK 58 and uses a development build.

```bash
npm install
npx expo prebuild --clean
npx expo run:ios
npx expo run:android
```

The sample shows initialization, availability, permission requests, sleep sessions, sleep aggregation, and workout sessions. Synthetic writes are available only for the Android sleep path.

## Development

```bash
npm ci
npm run build
npm run typecheck
npm run lint
npm test
npm pack --dry-run
```

The package uses [react-native-builder-bob](https://github.com/callstack/react-native-builder-bob) for the published JavaScript and declaration output. The Expo config plugin is type-checked from `plugin/src/` and has a plain JavaScript entry point at `plugin/index.js` for GitHub installs.

Native changes require a fresh development build. Use a physical iPhone for HealthKit workout data. Use a device or emulator with Health Connect for Android.

## Privacy

HealthX requests only the permissions supplied by the host app. Health data stays in the platform health store until the host app explicitly reads it. The library does not add advertising, analytics, remote upload, or a server endpoint. Review the host app's privacy policy and Apple and Google health data policies before sharing data with a third party.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Keep native changes, TypeScript types, permission declarations, tests, and example configuration in the same pull request. Run the full quality commands before opening a pull request.

## License

MIT. See [LICENSE](LICENSE).

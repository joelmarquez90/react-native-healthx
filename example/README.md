# HealthX example

The Expo development build reads workouts and sleep sessions from HealthKit or Health Connect. It requests read access only. Use a test account and synthetic records. HealthKit keeps the read decision private, so an empty result does not establish whether access was granted.

Use Node 22.22.2 or newer, npm, and the native toolchain for your platform. From the repository root run the following commands.

```sh
npm ci
cd example
npm ci
npx expo run:ios --device
# or
npx expo run:android
```

The native module requires a development build. Rebuild after changing a native permission, config plugin, Swift or Kotlin source. Initialize the client, request access, and query a period that includes the test records. Check the empty and denied paths on a device as well.

Before distributing an Android app, supply your own Health Connect rationale and privacy policy in the host. See the [package guide](../README.md).

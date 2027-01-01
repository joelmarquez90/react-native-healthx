# Contributing to react-native-healthx

Thanks for helping maintain HealthX. The public repository contains only the reusable library. Keep application-specific club policy, account identifiers, fixtures, and private workspace tooling out of this repository.

## Development setup

Use Node.js 22.22 or newer and npm 11.

```bash
git clone https://github.com/joelmarquez90/react-native-healthx.git
cd react-native-healthx
npm ci
npm run build
```

Run the quality checks before opening a pull request.

```bash
npm run typecheck
npm run lint
npm test
npm pack --dry-run
```

The `example` app uses Expo SDK 58 and React Native 0.88. Generate its native project only when you need a platform check.

```bash
npx expo prebuild --clean
npx expo run:ios
npx expo run:android
```

HealthKit requires a physical iPhone for meaningful workout data. Android checks require a device or emulator with Health Connect. Native changes need a fresh development build.

## Repository structure

- `src/` contains the public TypeScript API and platform adapters.
- `ios/` contains the HealthKit bridge.
- `android/` contains the Health Connect bridge.
- `plugin/src/` contains the typed Expo config plugin.
- `plugin/index.js` and `app.plugin.js` keep Expo prebuild usable from a GitHub or npm tarball before generated output exists.
- `example/` demonstrates the API on Expo.
- `__tests__/` contains the JavaScript contract tests.

## Changes

Keep the public data model platform-neutral. Add a type and a test when a new native field is exposed. Normalize platform-specific identifiers in the adapter layer. Request only the permissions required by the feature. Keep raw health data out of logs, analytics, examples, and test snapshots.

The config plugin must be idempotent. Run it twice in a clean Expo project and verify that permissions and queries are not duplicated. It must not make HealthKit a required device capability. Host applications own their Health Connect privacy rationale and activity declarations.

Use a focused test for each accepted behavior and each permission denial or unavailable-platform path. Treat a native-only check as unverified when no device is available and state that limitation in the pull request.

## Pull requests

Use a short imperative title and include the user-visible behavior, platform coverage, and verification commands. Include generated declaration output only when the package release process requires it. Do not commit `node_modules`, native example projects, coverage, or build output.

Breaking changes need a migration note and a version bump decision. Keep the package installable from a pinned Git commit and from its published npm tarball.

## Releases

Releases are prepared by the maintainers. A release updates the package version, changelog, generated build output, GitHub release, and npm publication together. Do not publish from a pull request or from an unreviewed working tree.

## License

By contributing, you agree that your work is licensed under the MIT license in [LICENSE](LICENSE).

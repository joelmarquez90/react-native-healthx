# Contributing to react-native-healthx

Thank you for your interest in contributing! This document outlines the architecture, development setup, and implementation plan.

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Development Setup](#development-setup)
- [Implementation Plan](#implementation-plan)
- [Code Style](#code-style)
- [Testing](#testing)
- [Pull Request Process](#pull-request-process)

---

## Architecture Overview

### Layer Diagram

```mermaid
graph TB
    subgraph JS["JavaScript Layer"]
        direction TB
        HEALTHX["HealthX (Main API)<br/>• sleep: SleepModule<br/>• requestPermissions()<br/>• initialize()"]
        TYPES["Types (TypeScript)<br/>• common.ts<br/>• permissions.ts<br/>• sleep.ts"]
    end

    subgraph ADAPT["Adapter Layer"]
        direction TB
        INTERFACE["PlatformAdapter (Interface)<br/>• checkAvailability()<br/>• initialize()<br/>• requestPermissions()<br/>• getSleepAdapter()"]

        subgraph ADAPTERS[" "]
            direction LR
            IOS_ADAPT["HealthKitAdapter<br/>(iOS)<br/>└── HealthKitSleepAdapter"]
            ANDROID_ADAPT["HealthConnectAdapter<br/>(Android)<br/>└── HealthConnectSleepAdapter"]
        end
    end

    subgraph NATIVE["Native Layer"]
        direction TB
        subgraph IOS_NATIVE["iOS (Swift)"]
            IOS_CODE["HealthX.swift<br/>SleepBridge.swift"]
            HEALTHKIT["HealthKit Framework<br/>(Apple)"]
        end

        subgraph ANDROID_NATIVE["Android (Kotlin)"]
            ANDROID_CODE["HealthXModule.kt<br/>SleepBridge.kt"]
            HEALTHCONNECT["Health Connect SDK<br/>(Google)"]
        end
    end

    HEALTHX --> TYPES
    JS --> INTERFACE
    INTERFACE --> IOS_ADAPT
    INTERFACE --> ANDROID_ADAPT
    IOS_ADAPT --> IOS_CODE
    ANDROID_ADAPT --> ANDROID_CODE
    IOS_CODE --> HEALTHKIT
    ANDROID_CODE --> HEALTHCONNECT

    style JS fill:#e1f5fe
    style ADAPT fill:#f3e5f5
    style NATIVE fill:#e8f5e9
```

### Key Design Decisions

1. **Unified Types**: All platform-specific data is normalized to common types
2. **Adapter Pattern**: Platform-specific code isolated in adapters
3. **Promise-based API**: Modern async/await for all operations
4. **TypeScript First**: Comprehensive types for all public APIs
5. **Graceful Degradation**: Handle platform limitations (e.g., iOS no-write)

---

## Development Setup

### Prerequisites

- Node.js 18+
- Yarn 3.x
- Xcode 15+ (for iOS development)
- Android Studio (for Android development)
- React Native CLI

### Setup Steps

```bash
# Clone the repository
git clone https://github.com/joelmarquez90/react-native-healthx.git
cd react-native-healthx

# Install dependencies
yarn install

# Build TypeScript
yarn prepare

# Run example app (iOS)
cd example
yarn ios

# Run example app (Android)
yarn android
```

### Project Structure

```
react-native-healthx/
├── src/                          # TypeScript source
│   ├── index.ts                  # Main entry point
│   ├── types/                    # Type definitions
│   │   ├── common.ts
│   │   ├── permissions.ts
│   │   └── sleep.ts
│   ├── modules/                  # Feature modules (future)
│   │   └── sleep/
│   └── adapters/                 # Platform adapters
│       ├── types.ts
│       ├── ios/
│       │   ├── HealthKitAdapter.ts
│       │   └── HealthKitSleepAdapter.ts
│       └── android/
│           ├── HealthConnectAdapter.ts
│           └── HealthConnectSleepAdapter.ts
├── ios/                          # Native iOS code
│   ├── HealthX.swift
│   ├── SleepBridge.swift
│   └── HealthX.xcodeproj
├── android/                      # Native Android code
│   ├── src/main/java/.../
│   │   ├── HealthXModule.kt
│   │   └── sleep/
│   └── build.gradle
├── example/                      # Example app
├── docs/                         # Documentation
└── __tests__/                    # Tests
```

---

## Implementation Plan

### Phase 1: Foundation (Current)

- [x] Project structure setup
- [x] TypeScript configuration
- [x] Type definitions (common, permissions, sleep)
- [x] Adapter interfaces
- [x] JavaScript adapter stubs
- [ ] Native module skeleton (iOS)
- [ ] Native module skeleton (Android)

### Phase 2: iOS HealthKit Integration

**Files to create/modify:**

1. `ios/HealthX.swift` - Main native module
2. `ios/SleepBridge.swift` - Sleep-specific bridge
3. `ios/HealthX.xcodeproj` - Xcode project
4. `RNHealthX.podspec` - CocoaPods spec

**Implementation tasks:**

```
[ ] Create Swift native module with @objc bridge
[ ] Implement HealthKit availability check
[ ] Implement permission request flow
[ ] Implement getSleepSamples query
[ ] Normalize HealthKit samples to unified format
[ ] Handle iOS 16+ sleep stages (CORE, DEEP, REM, AWAKE)
[ ] Implement JS-based aggregation for iOS
[ ] Test on physical device (HealthKit requires real device)
```

**Key code (Swift):**

```swift
@objc(HealthX)
class HealthX: NSObject {
    private let healthStore = HKHealthStore()

    @objc func isAvailable(_ resolve: @escaping RCTPromiseResolveBlock,
                          reject: @escaping RCTPromiseRejectBlock) {
        resolve(HKHealthStore.isHealthDataAvailable())
    }

    @objc func getSleepSamples(_ options: NSDictionary,
                               resolve: @escaping RCTPromiseResolveBlock,
                               reject: @escaping RCTPromiseRejectBlock) {
        let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis)!
        // ... query implementation
    }
}
```

### Phase 3: Android Health Connect Integration

**Files to create/modify:**

1. `android/src/main/java/.../HealthXModule.kt` - Main module
2. `android/src/main/java/.../sleep/SleepBridge.kt` - Sleep bridge
3. `android/build.gradle` - Dependencies

**Implementation tasks:**

```
[ ] Create Kotlin native module
[ ] Implement Health Connect SDK initialization
[ ] Implement permission request with new permission model
[ ] Implement readRecords for SleepSession
[ ] Implement insertRecords for writing sleep
[ ] Implement deleteRecords for removing sleep
[ ] Implement native aggregation
[ ] Normalize Health Connect data to unified format
[ ] Support both old and new React Native architecture
```

**Key code (Kotlin):**

```kotlin
class HealthXModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val healthConnectClient by lazy {
        HealthConnectClient.getOrCreate(reactContext)
    }

    @ReactMethod
    fun getSleepSessions(options: ReadableMap, promise: Promise) {
        scope.launch {
            val response = healthConnectClient.readRecords(
                ReadRecordsRequest(
                    recordType = SleepSessionRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(startTime, endTime)
                )
            )
            promise.resolve(normalizeRecords(response.records))
        }
    }
}
```

### Phase 4: Testing & Documentation

```
[ ] Unit tests for adapters (Jest)
[ ] Integration tests with mocked native modules
[ ] Example app with all features demonstrated
[ ] API documentation (TypeDoc)
[ ] Platform-specific setup guides
[ ] Troubleshooting guide
```

### Phase 5: Release & Maintenance

```
[ ] CI/CD with GitHub Actions
[ ] Automated npm publishing
[ ] Expo config plugin
[ ] Changelog automation
[ ] Issue templates
```

---

## Code Style

### TypeScript

- Use strict mode
- Explicit return types for public functions
- Use interfaces over types for object shapes
- Document public APIs with TSDoc

```typescript
/**
 * Get sleep sessions within a time range
 * @param options - Query options including date range
 * @returns Array of normalized sleep sessions
 */
async getSessions(options: GetSleepSessionsOptions): Promise<SleepSession[]>
```

### Native Code (iOS)

- Use Swift (not Objective-C) for new code
- Follow Apple's Swift API Design Guidelines
- Use async/await where possible (iOS 15+)

### Native Code (Android)

- Use Kotlin (not Java)
- Use coroutines for async operations
- Follow Android Kotlin style guide

### Commits

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add sleep aggregation for iOS
fix: handle empty sleep stages array
docs: update README with Android setup
chore: upgrade Health Connect SDK to 1.1.0
```

---

## Testing

### Unit Tests

```bash
# Run all tests
yarn test

# Run with coverage
yarn test --coverage

# Watch mode
yarn test --watch
```

### Manual Testing

Sleep data requires physical devices:

- **iOS**: HealthKit is not available in simulator
- **Android**: Health Connect can be tested in emulator with Health Connect test app

### Test Checklist

Before submitting a PR:

- [ ] TypeScript compiles without errors (`yarn typecheck`)
- [ ] ESLint passes (`yarn lint`)
- [ ] Unit tests pass (`yarn test`)
- [ ] Example app builds for iOS
- [ ] Example app builds for Android
- [ ] Manual testing on physical device (if native changes)

---

## Pull Request Process

1. **Fork** the repository
2. **Create** a feature branch (`git checkout -b feat/my-feature`)
3. **Implement** your changes with tests
4. **Ensure** all checks pass
5. **Submit** PR with clear description
6. **Address** review feedback
7. **Merge** after approval

### PR Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
How was this tested?

## Checklist
- [ ] TypeScript compiles
- [ ] Tests pass
- [ ] Documentation updated
- [ ] Example app works
```

---

## Questions?

- Open an [issue](https://github.com/joelmarquez90/react-native-healthx/issues)
- Start a [discussion](https://github.com/joelmarquez90/react-native-healthx/discussions)

Thank you for contributing!

# HealthX Example App

This is an example app demonstrating how to use `react-native-healthx` with Expo.

## Features Demonstrated

- **Initialization**: Check availability and initialize HealthX
- **Permissions**: Request and check health data permissions
- **Sleep Data**: Read sleep sessions with stages (AWAKE, LIGHT, DEEP, REM)
- **Aggregation**: Get sleep statistics over a time period
- **Write Data**: Write sleep sessions (Android only)

## Getting Started

### Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- For iOS: Xcode 14+ and a physical device (HealthKit doesn't work in simulator)
- For Android: Android Studio and Health Connect app installed

### Installation

```bash
cd example
npm install
```

### Running the App

#### iOS (Physical Device Required)

```bash
# Generate native code
npx expo prebuild --platform ios

# Run on device
npx expo run:ios --device
```

> **Note**: HealthKit is only available on physical iOS devices, not the simulator.

#### Android

```bash
# Generate native code
npx expo prebuild --platform android

# Run on emulator or device
npx expo run:android
```

> **Note**: Make sure Health Connect app is installed on your Android device/emulator.

### Development with Expo Go

This app **cannot** run in Expo Go because it requires native modules. You must use development builds:

```bash
# Create development build
npx expo prebuild
npx expo run:ios  # or run:android
```

## Usage Flow

1. **Check Availability**: Verify that health data is available on the device
2. **Initialize**: Initialize the HealthX library
3. **Request Permissions**: Request read/write permissions for sleep data
4. **Get Sessions**: Fetch sleep sessions from the last 7 days
5. **Get Stats**: View aggregated sleep statistics
6. **Write Session** (Android only): Write a sample sleep session

## Adding Test Data

### iOS
1. Open the Health app
2. Go to Browse → Sleep
3. Tap "Add Data"
4. Enter sleep times and save

### Android
1. Open Health Connect app
2. Go to Data and access → Sleep
3. Add sleep data manually or use a compatible sleep tracking app

## Project Structure

```
example/
├── App.tsx          # Main app with all examples
├── app.json         # Expo configuration with healthx plugin
├── package.json     # Dependencies
└── README.md        # This file
```

## Configuration

The `app.json` includes the HealthX plugin configuration:

```json
{
  "plugins": [
    [
      "react-native-healthx",
      {
        "healthSharePermission": "...",
        "healthUpdatePermission": "..."
      }
    ]
  ]
}
```

This automatically configures:
- **iOS**: HealthKit entitlements and Info.plist permissions
- **Android**: Health Connect permissions and intent filters

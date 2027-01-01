import Foundation
import HealthKit
import UIKit
import React

@objc(HealthX)
class HealthX: NSObject {

    private let healthStore = HKHealthStore()

    // MARK: - Availability

    @objc
    func isAvailable(_ resolve: @escaping RCTPromiseResolveBlock,
                     reject: @escaping RCTPromiseRejectBlock) {
        let available = HKHealthStore.isHealthDataAvailable()
        resolve([
            "isAvailable": available,
            "message": available ? "HealthKit is available" : "HealthKit is not available on this device"
        ])
    }

    // MARK: - Permissions

    @objc
    func requestPermissions(_ permissions: NSDictionary,
                           resolve: @escaping RCTPromiseResolveBlock,
                           reject: @escaping RCTPromiseRejectBlock) {
        guard HKHealthStore.isHealthDataAvailable() else {
            reject("E_HEALTH_NOT_AVAILABLE", "HealthKit is not available on this device", nil)
            return
        }

        var readTypes = Set<HKObjectType>()
        let writeTypes = Set<HKSampleType>()

        // Sleep permissions
        if let sleepPerms = permissions["sleep"] as? NSDictionary {
            if let readSleep = sleepPerms["read"] as? Bool, readSleep {
                if let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) {
                    readTypes.insert(sleepType)
                }
            }
            // Note: We don't add sleep to writeTypes as HealthKit doesn't allow
            // third-party apps to write sleep analysis data
        }

        if let workoutPerms = permissions["workouts"] as? NSDictionary,
           workoutPerms["read"] as? Bool == true {
            readTypes.insert(HKObjectType.workoutType())
        }

        if readTypes.isEmpty && writeTypes.isEmpty {
            resolve([:])
            return
        }

        healthStore.requestAuthorization(toShare: writeTypes, read: readTypes) { success, error in
            if let error = error {
                reject("E_PERMISSION_ERROR", error.localizedDescription, error)
                return
            }

            // Build result - Note: HealthKit doesn't tell us if permissions were granted,
            // only that the request was shown. We return the requested permissions.
            var result: [String: Any] = [:]

            if let sleepPerms = permissions["sleep"] as? NSDictionary {
                result["sleep"] = [
                    "read": sleepPerms["read"] as? Bool ?? false,
                    "write": false // iOS doesn't support sleep write
                ]
            }

            if let workoutPerms = permissions["workouts"] as? NSDictionary {
                result["workouts"] = [
                    "read": workoutPerms["read"] as? Bool ?? false,
                    "write": false
                ]
            }

            resolve(result)
        }
    }

    @objc
    func getPermissionStatus(_ resolve: @escaping RCTPromiseResolveBlock,
                            reject: @escaping RCTPromiseRejectBlock) {
        guard HKHealthStore.isHealthDataAvailable() else {
            reject("E_HEALTH_NOT_AVAILABLE", "HealthKit is not available on this device", nil)
            return
        }

        var result: [String: Any] = [:]

        // Check sleep permission status
        if HKObjectType.categoryType(forIdentifier: .sleepAnalysis) != nil {
            result["sleep"] = [
                "read": "unknown",
                "write": "denied" // iOS doesn't support sleep write
            ]
        }

        result["workouts"] = [
            "read": "unknown",
            "write": "denied"
        ]

        resolve(result)
    }

    @objc
    func openHealthSettings(_ resolve: @escaping RCTPromiseResolveBlock,
                           reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async {
            if let url = URL(string: "x-apple-health://") {
                if UIApplication.shared.canOpenURL(url) {
                    UIApplication.shared.open(url, options: [:]) { success in
                        resolve(success)
                    }
                } else {
                    // Fallback to Settings app
                    if let settingsUrl = URL(string: UIApplication.openSettingsURLString) {
                        UIApplication.shared.open(settingsUrl, options: [:]) { success in
                            resolve(success)
                        }
                    } else {
                        reject("E_CANNOT_OPEN", "Cannot open Health settings", nil)
                    }
                }
            }
        }
    }

    // MARK: - Sleep Data

    @objc
    func getSleepSamples(_ options: NSDictionary,
                        resolve: @escaping RCTPromiseResolveBlock,
                        reject: @escaping RCTPromiseRejectBlock) {
        guard HKHealthStore.isHealthDataAvailable() else {
            reject("E_HEALTH_NOT_AVAILABLE", "HealthKit is not available on this device", nil)
            return
        }

        guard let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) else {
            reject("E_TYPE_NOT_AVAILABLE", "Sleep analysis type not available", nil)
            return
        }

        // Parse options
        guard let startDate = parseISO8601Date(options["startDate"]) else {
            reject("E_INVALID_START_DATE", "Invalid or missing startDate", nil)
            return
        }

        let endDate: Date
        if let endDateValue = options["endDate"] {
            guard let parsed = parseISO8601Date(endDateValue) else {
                reject("E_INVALID_END_DATE", "Invalid endDate", nil)
                return
            }
            endDate = parsed
        } else {
            endDate = Date()
        }

        guard endDate >= startDate else {
            reject("E_INVALID_DATE_RANGE", "endDate must be on or after startDate", nil)
            return
        }

        let limit = options["limit"] as? Int ?? HKObjectQueryNoLimit
        let ascending = options["ascending"] as? Bool ?? false

        // Build predicate
        let predicate = HKQuery.predicateForSamples(
            withStart: startDate,
            end: endDate,
            options: .strictStartDate
        )

        // Sort descriptor
        let sortDescriptor = NSSortDescriptor(
            key: HKSampleSortIdentifierEndDate,
            ascending: ascending
        )

        // Execute query
        let query = HKSampleQuery(
            sampleType: sleepType,
            predicate: predicate,
            limit: limit,
            sortDescriptors: [sortDescriptor]
        ) { [weak self] _, samples, error in
            if let error = error {
                reject("E_QUERY_ERROR", error.localizedDescription, error)
                return
            }

            guard let samples = samples as? [HKCategorySample] else {
                resolve([])
                return
            }

            let results = samples.map { sample -> [String: Any] in
                return self?.sampleToDictionary(sample) ?? [:]
            }

            resolve(results)
        }

        healthStore.execute(query)
    }

    // MARK: - Workout Data

    @objc
    func getWorkoutSamples(_ options: NSDictionary,
                           resolve: @escaping RCTPromiseResolveBlock,
                           reject: @escaping RCTPromiseRejectBlock) {
        guard HKHealthStore.isHealthDataAvailable() else {
            reject("E_HEALTH_NOT_AVAILABLE", "HealthKit is not available on this device", nil)
            return
        }

        guard let startDate = parseISO8601Date(options["startDate"]) else {
            reject("E_INVALID_START_DATE", "Invalid or missing startDate", nil)
            return
        }

        let endDate: Date
        if let endDateValue = options["endDate"] {
            guard let parsed = parseISO8601Date(endDateValue) else {
                reject("E_INVALID_END_DATE", "Invalid endDate", nil)
                return
            }
            endDate = parsed
        } else {
            endDate = Date()
        }

        guard endDate >= startDate else {
            reject("E_INVALID_DATE_RANGE", "endDate must be on or after startDate", nil)
            return
        }

        let requestedLimit = options["limit"] as? Int ?? HKObjectQueryNoLimit
        let limit = requestedLimit > 0 ? requestedLimit : HKObjectQueryNoLimit
        let ascending = options["ascending"] as? Bool ?? false
        let predicate = HKQuery.predicateForSamples(
            withStart: startDate,
            end: endDate,
            options: .strictStartDate
        )
        let sortDescriptor = NSSortDescriptor(
            key: HKSampleSortIdentifierStartDate,
            ascending: ascending
        )
        let query = HKSampleQuery(
            sampleType: HKObjectType.workoutType(),
            predicate: predicate,
            limit: limit,
            sortDescriptors: [sortDescriptor]
        ) { [weak self] _, samples, error in
            if let error = error {
                reject("E_QUERY_ERROR", error.localizedDescription, error)
                return
            }

            guard let workouts = samples as? [HKWorkout] else {
                resolve([])
                return
            }

            let results = workouts.map { workout -> [String: Any] in
                self?.workoutToDictionary(workout) ?? [:]
            }
            resolve(results)
        }

        healthStore.execute(query)
    }

    // MARK: - Helper Methods

    private func parseISO8601Date(_ value: Any?) -> Date? {
        guard let string = value as? String else { return nil }

        let fractionalFormatter = ISO8601DateFormatter()
        fractionalFormatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        if let date = fractionalFormatter.date(from: string) {
            return date
        }

        let wholeSecondsFormatter = ISO8601DateFormatter()
        wholeSecondsFormatter.formatOptions = [.withInternetDateTime]
        return wholeSecondsFormatter.date(from: string)
    }

    private func sampleToDictionary(_ sample: HKCategorySample) -> [String: Any] {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]

        return [
            "id": sample.uuid.uuidString,
            "startDate": formatter.string(from: sample.startDate),
            "endDate": formatter.string(from: sample.endDate),
            "value": sleepValueToString(sample.value),
            "sourceName": sample.sourceRevision.source.name,
            "sourceId": sample.sourceRevision.source.bundleIdentifier
        ]
    }

    private func workoutToDictionary(_ workout: HKWorkout) -> [String: Any] {
        var recordingMethod = "UNKNOWN"
        if let userEntered = workout.metadata?[HKMetadataKeyWasUserEntered] as? NSNumber {
            recordingMethod = userEntered.boolValue ? "MANUAL" : "ACTIVE"
        } else if workout.device != nil {
            recordingMethod = "ACTIVE"
        }

        var result: [String: Any] = [
            "id": workout.uuid.uuidString,
            "workoutType": workoutActivityTypeToString(workout.workoutActivityType),
            "startDate": iso8601String(workout.startDate),
            "endDate": iso8601String(workout.endDate),
            "durationSeconds": workout.duration,
            "recordingMethod": recordingMethod
        ]

        // HealthKit only identifies a watch through the source revision's
        // product type. Do not infer it from the recording method or from the
        // presence of another device field, and never override manual entry.
        if recordingMethod != "MANUAL",
           let productType = workout.sourceRevision.productType,
           productType.hasPrefix("Watch") {
            result["deviceType"] = "WATCH"
        }

        return result
    }

    private func iso8601String(_ date: Date) -> String {
        let formatter = ISO8601DateFormatter()
        formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        return formatter.string(from: date)
    }

    private func workoutActivityTypeToString(_ type: HKWorkoutActivityType) -> String {
        let labels: [UInt: String] = [
            HKWorkoutActivityType.rugby.rawValue: "RUGBY",
            HKWorkoutActivityType.functionalStrengthTraining.rawValue: "FUNCTIONAL_TRAINING",
            HKWorkoutActivityType.traditionalStrengthTraining.rawValue: "STRENGTH_TRAINING",
            HKWorkoutActivityType.highIntensityIntervalTraining.rawValue: "INTERVAL_TRAINING",
            HKWorkoutActivityType.running.rawValue: "RUNNING",
            HKWorkoutActivityType.cycling.rawValue: "CYCLING",
            HKWorkoutActivityType.swimming.rawValue: "SWIMMING",
            HKWorkoutActivityType.walking.rawValue: "WALKING",
            HKWorkoutActivityType.americanFootball.rawValue: "AMERICAN_FOOTBALL",
            HKWorkoutActivityType.badminton.rawValue: "BADMINTON",
            HKWorkoutActivityType.baseball.rawValue: "BASEBALL",
            HKWorkoutActivityType.basketball.rawValue: "BASKETBALL",
            HKWorkoutActivityType.boxing.rawValue: "BOXING",
            HKWorkoutActivityType.crossTraining.rawValue: "CROSS_TRAINING",
            HKWorkoutActivityType.elliptical.rawValue: "ELLIPTICAL",
            HKWorkoutActivityType.golf.rawValue: "GOLF",
            HKWorkoutActivityType.gymnastics.rawValue: "GYMNASTICS",
            HKWorkoutActivityType.hiking.rawValue: "HIKING",
            HKWorkoutActivityType.martialArts.rawValue: "MARTIAL_ARTS",
            HKWorkoutActivityType.rowing.rawValue: "ROWING",
            HKWorkoutActivityType.soccer.rawValue: "SOCCER",
            HKWorkoutActivityType.tennis.rawValue: "TENNIS",
            HKWorkoutActivityType.volleyball.rawValue: "VOLLEYBALL",
            HKWorkoutActivityType.yoga.rawValue: "YOGA"
        ]
        return labels[type.rawValue] ?? "WORKOUT_\(type.rawValue)"
    }

    private func sleepValueToString(_ value: Int) -> String {
        if #available(iOS 16.0, *) {
            switch HKCategoryValueSleepAnalysis(rawValue: value) {
            case .inBed:
                return "INBED"
            case .asleepUnspecified:
                return "ASLEEP"
            case .asleepCore:
                return "CORE"
            case .asleepDeep:
                return "DEEP"
            case .asleepREM:
                return "REM"
            case .awake:
                return "AWAKE"
            default:
                return "UNKNOWN"
            }
        } else {
            // iOS 15 and earlier
            switch HKCategoryValueSleepAnalysis(rawValue: value) {
            case .inBed:
                return "INBED"
            case .asleep:
                return "ASLEEP"
            case .awake:
                return "AWAKE"
            default:
                return "UNKNOWN"
            }
        }
    }

    // MARK: - Module Setup

    @objc
    static func requiresMainQueueSetup() -> Bool {
        return false
    }
}

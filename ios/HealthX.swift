import Foundation
import HealthKit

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
        var writeTypes = Set<HKSampleType>()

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
        if let sleepType = HKObjectType.categoryType(forIdentifier: .sleepAnalysis) {
            let status = healthStore.authorizationStatus(for: sleepType)
            result["sleep"] = [
                "read": statusToString(status),
                "write": "denied" // iOS doesn't support sleep write
            ]
        }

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
        guard let startDateString = options["startDate"] as? String,
              let startDate = ISO8601DateFormatter().date(from: startDateString) else {
            reject("E_INVALID_START_DATE", "Invalid or missing startDate", nil)
            return
        }

        let endDate: Date
        if let endDateString = options["endDate"] as? String,
           let parsed = ISO8601DateFormatter().date(from: endDateString) {
            endDate = parsed
        } else {
            endDate = Date()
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

    // MARK: - Helper Methods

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

    private func statusToString(_ status: HKAuthorizationStatus) -> String {
        switch status {
        case .notDetermined:
            return "not_determined"
        case .sharingDenied:
            return "denied"
        case .sharingAuthorized:
            return "granted"
        @unknown default:
            return "not_determined"
        }
    }

    // MARK: - Module Setup

    @objc
    static func requiresMainQueueSetup() -> Bool {
        return false
    }
}

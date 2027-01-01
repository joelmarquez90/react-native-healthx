package com.healthx

import android.content.Intent
import androidx.activity.ComponentActivity
import androidx.activity.result.ActivityResultLauncher
import android.net.Uri
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.metadata.Device
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.facebook.react.bridge.*
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneOffset

class HealthXModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private var healthConnectClient: HealthConnectClient? = null
    // Access only from the UI thread. AndroidX dispatches the runtime
    // permission contract on Android 14+ and the provider activity on older OSes.
    private var permissionLauncher: ActivityResultLauncher<Set<String>>? = null

    override fun getName(): String = NAME

    private fun getOrCreateClient(): HealthConnectClient {
        return healthConnectClient ?: run {
            val client = HealthConnectClient.getOrCreate(reactApplicationContext)
            healthConnectClient = client
            client
        }
    }

    // MARK: - Availability

    @ReactMethod
    fun isAvailable(promise: Promise) {
        val status = HealthConnectClient.getSdkStatus(reactApplicationContext)
        val result = Arguments.createMap().apply {
            when (status) {
                HealthConnectClient.SDK_AVAILABLE -> {
                    putBoolean("isAvailable", true)
                    putString("message", "Health Connect is available")
                }
                HealthConnectClient.SDK_UNAVAILABLE -> {
                    putBoolean("isAvailable", false)
                    putString("reason", "not_supported")
                    putString("message", "Health Connect is not supported on this device")
                }
                HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> {
                    putBoolean("isAvailable", false)
                    putString("reason", "not_installed")
                    putString("message", "Health Connect app needs to be installed or updated")
                }
                else -> {
                    putBoolean("isAvailable", false)
                    putString("reason", "unknown")
                    putString("message", "Unknown Health Connect status")
                }
            }
        }
        promise.resolve(result)
    }

    // MARK: - Permissions

    @ReactMethod
    fun requestPermissions(permissions: ReadableMap, promise: Promise) {
        scope.launch {
            try {
                val permissionsToRequest = mutableSetOf<String>()

                // Parse sleep permissions
                if (permissions.hasKey("sleep")) {
                    val sleepPerms = permissions.getMap("sleep")
                    if (sleepPerms?.hasKey("read") == true && sleepPerms.getBoolean("read")) {
                        permissionsToRequest.add(
                            HealthPermission.getReadPermission(SleepSessionRecord::class)
                        )
                    }
                    if (sleepPerms?.hasKey("write") == true && sleepPerms.getBoolean("write")) {
                        permissionsToRequest.add(
                            HealthPermission.getWritePermission(SleepSessionRecord::class)
                        )
                    }
                }

                if (permissions.hasKey("workouts")) {
                    val workoutPerms = permissions.getMap("workouts")
                    if (workoutPerms?.hasKey("read") == true && workoutPerms.getBoolean("read")) {
                        permissionsToRequest.add(
                            HealthPermission.getReadPermission(ExerciseSessionRecord::class)
                        )
                    }
                }

                val client = getOrCreateClient()

                // Check which permissions are already granted
                val granted = client.permissionController.getGrantedPermissions()

                // Request permissions that are not yet granted
                val toRequest = permissionsToRequest - granted

                if (toRequest.isNotEmpty()) {
                    reactApplicationContext.runOnUiQueueThread {
                        val activity = reactApplicationContext.currentActivity as? ComponentActivity
                        if (activity == null) {
                            promise.reject("E_NO_FOREGROUND_ACTIVITY", "Health Connect permissions require a foreground ComponentActivity")
                            return@runOnUiQueueThread
                        }
                        if (permissionLauncher != null) {
                            promise.reject("E_PERMISSION_ERROR", "A Health Connect permission request is already in progress")
                            return@runOnUiQueueThread
                        }
                        try {
                            val launcher = activity.activityResultRegistry.register(
                                "com.healthx.permissions",
                                PermissionController.createRequestPermissionResultContract()
                            ) {
                                permissionLauncher?.unregister()
                                permissionLauncher = null
                                scope.launch {
                                    try {
                                        promise.resolve(buildPermissionResult(permissions, client.permissionController.getGrantedPermissions()))
                                    } catch (e: Exception) {
                                        promise.reject("E_PERMISSION_ERROR", e.message, e)
                                    }
                                }
                            }
                            permissionLauncher = launcher
                            launcher.launch(toRequest)
                        } catch (e: Exception) {
                            permissionLauncher?.unregister()
                            permissionLauncher = null
                            promise.reject("E_PERMISSION_ERROR", e.message, e)
                        }
                    }
                } else {
                    promise.resolve(buildPermissionResult(permissions, granted))
                }
            } catch (e: Exception) {
                promise.reject("E_PERMISSION_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun getPermissionStatus(promise: Promise) {
        scope.launch {
            try {
                val client = getOrCreateClient()
                val granted = client.permissionController.getGrantedPermissions()

                val result = Arguments.createMap()

                // Check sleep permissions
                val sleepResult = Arguments.createMap().apply {
                    val readPermission = HealthPermission.getReadPermission(SleepSessionRecord::class)
                    val writePermission = HealthPermission.getWritePermission(SleepSessionRecord::class)

                    putString("read", if (granted.contains(readPermission)) "granted" else "not_determined")
                    putString("write", if (granted.contains(writePermission)) "granted" else "not_determined")
                }
                result.putMap("sleep", sleepResult)

                val workoutResult = Arguments.createMap().apply {
                    val readPermission = HealthPermission.getReadPermission(ExerciseSessionRecord::class)

                    putString("read", if (granted.contains(readPermission)) "granted" else "not_determined")
                    putString("write", "denied")
                }
                result.putMap("workouts", workoutResult)

                promise.resolve(result)
            } catch (e: Exception) {
                promise.reject("E_PERMISSION_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun openHealthSettings(promise: Promise) {
        try {
            val intent = Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS)
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            reactApplicationContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            // Fallback: try to open Health Connect app
            try {
                val intent = Intent(Intent.ACTION_VIEW).apply {
                    data = Uri.parse("market://details?id=com.google.android.apps.healthdata")
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                reactApplicationContext.startActivity(intent)
                promise.resolve(true)
            } catch (e2: Exception) {
                promise.reject("E_CANNOT_OPEN", "Cannot open Health Connect settings", e2)
            }
        }
    }

    // MARK: - Sleep Data

    @ReactMethod
    fun getSleepSessions(options: ReadableMap, promise: Promise) {
        scope.launch {
            try {
                val client = getOrCreateClient()

                // Parse options
                val startDate = options.getString("startDate")
                    ?: throw IllegalArgumentException("startDate is required")
                val endDate = options.getString("endDate") ?: Instant.now().toString()

                val startInstant = Instant.parse(startDate)
                val endInstant = Instant.parse(endDate)
                require(!endInstant.isBefore(startInstant)) {
                    "endDate must be on or after startDate"
                }

                val limit = if (options.hasKey("limit")) options.getInt("limit") else 100
                val ascending = if (options.hasKey("ascending")) options.getBoolean("ascending") else false

                // Build request
                val request = ReadRecordsRequest(
                    recordType = SleepSessionRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(startInstant, endInstant),
                    ascendingOrder = ascending,
                    pageSize = limit
                )

                // Execute query
                val response = client.readRecords(request)

                // Convert to JS array
                val results = Arguments.createArray()

                for (record in response.records) {
                    val sessionMap = Arguments.createMap().apply {
                        putString("id", record.metadata.id)
                        putString("startTime", record.startTime.toString())
                        putString("endTime", record.endTime.toString())
                        putString("startZoneOffset", record.startZoneOffset?.toString())
                        putString("endZoneOffset", record.endZoneOffset?.toString())

                        // Title and notes
                        record.title?.let { putString("title", it) }
                        record.notes?.let { putString("notes", it) }

                        // Metadata
                        val metadata = Arguments.createMap().apply {
                            putString("id", record.metadata.id)
                            putString("dataOrigin", record.metadata.dataOrigin.packageName)
                            record.metadata.lastModifiedTime?.let {
                                putString("lastModifiedTime", it.toString())
                            }
                        }
                        putMap("metadata", metadata)

                        // Sleep stages
                        val stagesArray = Arguments.createArray()
                        for (stage in record.stages) {
                            val stageMap = Arguments.createMap().apply {
                                putString("startTime", stage.startTime.toString())
                                putString("endTime", stage.endTime.toString())
                                putInt("stage", stage.stage)
                            }
                            stagesArray.pushMap(stageMap)
                        }
                        putArray("stages", stagesArray)
                    }
                    results.pushMap(sessionMap)
                }

                promise.resolve(results)
            } catch (e: Exception) {
                promise.reject("E_QUERY_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun getWorkoutSessions(options: ReadableMap, promise: Promise) {
        scope.launch {
            try {
                val client = getOrCreateClient()
                val startDate = options.getString("startDate")
                    ?: throw IllegalArgumentException("startDate is required")
                val endDate = options.getString("endDate") ?: Instant.now().toString()
                val startInstant = Instant.parse(startDate)
                val endInstant = Instant.parse(endDate)
                require(!endInstant.isBefore(startInstant)) {
                    "endDate must be on or after startDate"
                }
                val requestedLimit = if (options.hasKey("limit")) options.getInt("limit") else 100
                val limit = requestedLimit.coerceIn(1, 1000)
                val ascending = if (options.hasKey("ascending")) options.getBoolean("ascending") else false
                val request = ReadRecordsRequest(
                    recordType = ExerciseSessionRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(startInstant, endInstant),
                    ascendingOrder = ascending,
                    pageSize = limit
                )
                val response = client.readRecords(request)
                val results = Arguments.createArray()
                response.records.take(limit).forEach { record ->
                    val recordingMethod = record.metadata.recordingMethod
                    val sessionMap = Arguments.createMap().apply {
                        putString("id", record.metadata.id)
                        putInt("exerciseType", record.exerciseType)
                        putString("workoutType", exerciseTypeToString(record.exerciseType))
                        putString("startTime", record.startTime.toString())
                        putString("endTime", record.endTime.toString())
                        putDouble(
                            "durationSeconds",
                            java.time.Duration.between(record.startTime, record.endTime).seconds.toDouble()
                        )
                        putString("recordingMethod", recordingMethodToString(recordingMethod))
                        if (
                            recordingMethod != Metadata.RECORDING_METHOD_MANUAL_ENTRY &&
                            record.metadata.device?.type == Device.TYPE_WATCH
                        ) {
                            putString("deviceType", "WATCH")
                        }
                    }
                    results.pushMap(sessionMap)
                }
                promise.resolve(results)
            } catch (e: Exception) {
                promise.reject("E_QUERY_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun writeSleepSession(options: ReadableMap, promise: Promise) {
        scope.launch {
            try {
                val client = getOrCreateClient()

                // Parse options
                val startTime = options.getString("startTime")
                    ?: throw IllegalArgumentException("startTime is required")
                val endTime = options.getString("endTime")
                    ?: throw IllegalArgumentException("endTime is required")

                val startInstant = Instant.parse(startTime)
                val endInstant = Instant.parse(endTime)

                // Parse stages if provided
                val stages = mutableListOf<SleepSessionRecord.Stage>()
                if (options.hasKey("stages")) {
                    val stagesArray = options.getArray("stages")
                    stagesArray?.let { arr ->
                        for (i in 0 until arr.size()) {
                            val stageMap = requireNotNull(arr.getMap(i)) { "Invalid sleep stage" }
                            val stageStartTime = Instant.parse(stageMap.getString("startTime"))
                            val stageEndTime = Instant.parse(stageMap.getString("endTime"))
                            val stageType = stageMap.getInt("stage")

                            stages.add(
                                SleepSessionRecord.Stage(
                                    startTime = stageStartTime,
                                    endTime = stageEndTime,
                                    stage = stageType
                                )
                            )
                        }
                    }
                }

                // Build record
                val record = SleepSessionRecord(
                    startTime = startInstant,
                    endTime = endInstant,
                    startZoneOffset = ZoneOffset.systemDefault().rules.getOffset(startInstant),
                    endZoneOffset = ZoneOffset.systemDefault().rules.getOffset(endInstant),
                    metadata = Metadata.manualEntry(),
                    stages = stages,
                    title = options.getString("title"),
                    notes = options.getString("notes")
                )

                // Insert record
                val result = client.insertRecords(listOf(record))

                if (result.recordIdsList.isNotEmpty()) {
                    promise.resolve(result.recordIdsList[0])
                } else {
                    promise.reject("E_INSERT_ERROR", "Failed to insert sleep session", null)
                }
            } catch (e: Exception) {
                promise.reject("E_INSERT_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun deleteSleepSession(id: String, promise: Promise) {
        scope.launch {
            try {
                val client = getOrCreateClient()
                client.deleteRecords(
                    recordType = SleepSessionRecord::class,
                    recordIdsList = listOf(id),
                    clientRecordIdsList = emptyList()
                )
                promise.resolve(true)
            } catch (e: Exception) {
                promise.reject("E_DELETE_ERROR", e.message, e)
            }
        }
    }

    @ReactMethod
    fun aggregateSleep(options: ReadableMap, promise: Promise) {
        scope.launch {
            try {
                val client = getOrCreateClient()

                // Parse options
                val startDate = options.getString("startDate")
                    ?: throw IllegalArgumentException("startDate is required")
                val endDate = options.getString("endDate") ?: Instant.now().toString()

                val startInstant = Instant.parse(startDate)
                val endInstant = Instant.parse(endDate)

                // Use aggregate request
                val request = androidx.health.connect.client.request.AggregateRequest(
                    metrics = setOf(SleepSessionRecord.SLEEP_DURATION_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(startInstant, endInstant)
                )

                val response = client.aggregate(request)

                val result = Arguments.createMap().apply {
                    val totalDuration = response[SleepSessionRecord.SLEEP_DURATION_TOTAL]
                    putDouble("SLEEP_DURATION_TOTAL", totalDuration?.seconds?.toDouble() ?: 0.0)

                    val originsArray = Arguments.createArray()
                    for (origin in response.dataOrigins) {
                        originsArray.pushString(origin.packageName)
                    }
                    putArray("dataOrigins", originsArray)
                }

                promise.resolve(result)
            } catch (e: Exception) {
                promise.reject("E_AGGREGATE_ERROR", e.message, e)
            }
        }
    }

    private fun recordingMethodToString(method: Int): String {
        return when (method) {
            Metadata.RECORDING_METHOD_ACTIVELY_RECORDED -> "ACTIVE"
            Metadata.RECORDING_METHOD_AUTOMATICALLY_RECORDED -> "AUTOMATIC"
            Metadata.RECORDING_METHOD_MANUAL_ENTRY -> "MANUAL"
            else -> "UNKNOWN"
        }
    }

    private fun exerciseTypeToString(type: Int): String {
        return when (type) {
            ExerciseSessionRecord.EXERCISE_TYPE_RUGBY -> "RUGBY"
            ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,
            ExerciseSessionRecord.EXERCISE_TYPE_WEIGHTLIFTING -> "STRENGTH_TRAINING"
            ExerciseSessionRecord.EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING,
            ExerciseSessionRecord.EXERCISE_TYPE_BOOT_CAMP -> "INTERVAL_TRAINING"
            ExerciseSessionRecord.EXERCISE_TYPE_CALISTHENICS -> "FUNCTIONAL_TRAINING"
            ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
            ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL -> "RUNNING"
            ExerciseSessionRecord.EXERCISE_TYPE_BIKING,
            ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY -> "CYCLING"
            ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER,
            ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL -> "SWIMMING"
            ExerciseSessionRecord.EXERCISE_TYPE_WALKING -> "WALKING"
            else -> "OTHER_WORKOUT"
        }
    }

    private fun buildPermissionResult(request: ReadableMap, granted: Set<String>): WritableMap {
        val result = Arguments.createMap()
        if (request.hasKey("sleep")) {
            val sleepRequest = request.getMap("sleep")
            val sleepResult = Arguments.createMap().apply {
                val read = HealthPermission.getReadPermission(SleepSessionRecord::class)
                val write = HealthPermission.getWritePermission(SleepSessionRecord::class)
                putBoolean("read", sleepRequest?.getBoolean("read") == true && granted.contains(read))
                putBoolean("write", sleepRequest?.getBoolean("write") == true && granted.contains(write))
            }
            result.putMap("sleep", sleepResult)
        }
        if (request.hasKey("workouts")) {
            val workoutRequest = request.getMap("workouts")
            val read = HealthPermission.getReadPermission(ExerciseSessionRecord::class)
            val workoutResult = Arguments.createMap().apply {
                putBoolean("read", workoutRequest?.getBoolean("read") == true && granted.contains(read))
                putBoolean("write", false)
            }
            result.putMap("workouts", workoutResult)
        }
        return result
    }

    companion object {
        const val NAME = "HealthX"
    }
}

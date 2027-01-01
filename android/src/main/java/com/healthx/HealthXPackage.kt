package com.healthx

import android.os.Build
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class HealthXPackage : ReactPackage {

    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        // Never load the AndroidX client or java.time records below the provider minimum.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) {
            return listOf(UnsupportedHealthXModule(reactContext))
        }
        return listOf(HealthXModule(reactContext))
    }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> {
        return emptyList()
    }
}

class UnsupportedHealthXModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
    override fun getName(): String = "HealthX"

    @ReactMethod
    fun isAvailable(promise: Promise) {
        promise.resolve(Arguments.createMap().apply {
            putBoolean("isAvailable", false)
            putString("reason", "not_supported")
        })
    }
}

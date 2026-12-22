package expo.modules.focusblocker

import android.Manifest
import android.app.AppOpsManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import android.graphics.Bitmap
import android.graphics.drawable.BitmapDrawable
import android.graphics.Canvas
import android.util.Base64
import java.io.ByteArrayOutputStream
import android.app.AlarmManager
import android.app.PendingIntent
import android.app.TimePickerDialog
import android.os.Build
import android.util.Log
import androidx.core.graphics.ColorUtils


class FocusBlockerModule : Module() {
    override fun definition() = ModuleDefinition {
        Name("FocusBlocker")

        Function("hasUsagePermission") {
            val context = appContext.reactContext ?: return@Function false
            return@Function hasUsageAccess(context)
        }

        Function("requestUsagePermission") {
            val activity = appContext.currentActivity
            val context = activity ?: appContext.reactContext
            if (context != null) {
                val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
                    if (activity == null) {
                        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    }
                }
                try {
                    context.startActivity(intent)
                } catch (e: Exception) {
                    Log.e("FocusBlocker", "Failed to open usage access settings", e)
                }
            }
        }

        Function("hasOverlayPermission") {
            val context = appContext.reactContext ?: return@Function false
            return@Function hasOverlayAccess(context)
        }

        Function("requestOverlayPermission") {
            val context = appContext.reactContext
            if (context != null && !Settings.canDrawOverlays(context)) {
                val intent = Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    android.net.Uri.parse("package:" + context.packageName)
                )
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                context.startActivity(intent)
            }
        }

        Function("hasBatteryPermission") {
            val context = appContext.reactContext ?: return@Function false
            return@Function hasBatteryExemption(context)
        }

        Function("requestBatteryPermission") {
            val context = appContext.reactContext
            if (context != null) {
                val powerManager = context.getSystemService(Context.POWER_SERVICE) as android.os.PowerManager
                if (!powerManager.isIgnoringBatteryOptimizations(context.packageName)) {
                    val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS)
                    intent.data = android.net.Uri.parse("package:" + context.packageName)
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    context.startActivity(intent)
                }
            }
        }

        Function("hasExactAlarmPermission") {
            val context = appContext.reactContext ?: return@Function false
            return@Function hasExactAlarmAccess(context)
        }

        Function("requestExactAlarmPermission") {
            val context = appContext.reactContext
            if (context != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                if (!alarmManager.canScheduleExactAlarms()) {
                    val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM)
                    intent.data = android.net.Uri.parse("package:" + context.packageName)
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                    try {
                        context.startActivity(intent)
                    } catch (e: Exception) {
                    }
                }
            }
        }

        Function("hasNotificationListenerPermission") {
            val context = appContext.reactContext ?: return@Function false
            val enabledListeners = androidx.core.app.NotificationManagerCompat.getEnabledListenerPackages(context)
            return@Function enabledListeners.contains(context.packageName)
        }

        Function("requestNotificationListenerPermission") {
            val context = appContext.reactContext
            if (context != null) {
                val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                try {
                    context.startActivity(intent)
                } catch (e: Exception) {
                    Log.e("FocusBlocker", "Failed to open notification listener settings", e)
                }
            }
        }

        Function("setSilenceNotifications") { enabled: Boolean ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit().putBoolean("silenceNotifications", enabled).apply()

                if (!enabled) {
                    LockoutNotificationListener.clearSessionState()
                }
            }
        }

        Function("goHome") {
            val context = appContext.reactContext
            if (context != null) {
                val intent = Intent(Intent.ACTION_MAIN)
                intent.addCategory(Intent.CATEGORY_HOME)
                intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK
                context.startActivity(intent)
            }
        }

        AsyncFunction("startService") { customBlockedApps: List<String>, durationMs: Double, isStrict: Boolean?, silenceNotification: Boolean?, promise: expo.modules.kotlin.Promise ->
            try {
                val context = appContext.reactContext
                if (context != null) {
                    val intent = Intent(context, FocusService::class.java)

                    intent.putStringArrayListExtra("customBlockedApps", ArrayList(customBlockedApps))

                    intent.putExtra("durationMs", durationMs)
                    intent.putExtra("isStrict", isStrict ?: false)
                    intent.putExtra("silenceNotifications", silenceNotification ?: false)

                    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                        context.startForegroundService(intent)
                    } else {
                        context.startService(intent)
                    }
                    promise.resolve("Service Started Successfully")
                } else {
                    promise.reject("ERR_NO_CONTEXT", "Context is null", null)
                }
            } catch (e: Exception) {
                promise.reject("ERR_START_FAILED", e.message ?: "Unknown error", e)
            }
        }

        AsyncFunction("stopService") { promise: expo.modules.kotlin.Promise ->
            try {
                val context = appContext.reactContext
                if (context != null) {
                    val intent = Intent(context, FocusService::class.java)
                    FocusService.clearActiveSessionPrefs(context)
                    context.stopService(intent)
                    promise.resolve("Service Stopped Successfully")
                } else {
                    promise.reject("ERR_NO_CONTEXT", "Context is null", null)
                }
            } catch (e: Exception) {
                promise.reject("ERR_STOP_FAILED", e.message ?: "Unknown error", e)
            }
        }

        Function("getActiveSession") {
            if (FocusService.isServiceActive) {
                return@Function mapOf(
                    "isActive" to true,
                    "startTime" to FocusService.activeStartTime.toDouble(),
                    "endTime" to FocusService.activeEndTime.toDouble(),
                    "isStrict" to FocusService.isStrictActive,
                    "breakEndTime" to FocusService.breakEndTime.toDouble(),
                    "breaksRemaining" to FocusService.breaksRemaining,
                    "totalBreakMs" to FocusService.totalBreakMs.toDouble(),
                    "origin" to FocusService.sessionOrigin,
                    "targetDurationMs" to FocusService.sessionTargetDurationMs.toDouble()
                )
            }
            return@Function null
        }

        Function("startBreak") { durationMinutes: Double ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            FocusService.startBreak(context, durationMinutes)
        }

        Function("endBreak") {
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            FocusService.endBreak(context)
        }

        Function("getAvailableBreaks") {
            return@Function FocusService.getAvailableBreaks()
        }

        Function("updateGlobalBlocklist") { apps: List<String> ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit().putString("customBlockedApps", apps.joinToString(",")).apply()
            }
        }

        AsyncFunction("getInstalledApps") { promise: expo.modules.kotlin.Promise ->
            val context = appContext.reactContext
            if (context != null) {
                val pm = context.packageManager
                val packages = pm.getInstalledApplications(android.content.pm.PackageManager.GET_META_DATA)
                val appsList = mutableListOf<Map<String, String>>()

                for (app in packages) {
                    if (app.packageName == context.packageName) continue

                    if (pm.getLaunchIntentForPackage(app.packageName) != null) {
                        val appName = app.loadLabel(pm).toString()
                        var base64Icon = ""

                        try {
                            val drawable = pm.getApplicationIcon(app.packageName)
                            val bitmap = if (drawable is BitmapDrawable) {
                                drawable.bitmap
                            } else {
                                val bmp = Bitmap.createBitmap(
                                    drawable.intrinsicWidth.coerceAtLeast(1),
                                    drawable.intrinsicHeight.coerceAtLeast(1),
                                    Bitmap.Config.ARGB_8888
                                )
                                val canvas = Canvas(bmp)
                                drawable.setBounds(0, 0, canvas.width, canvas.height)
                                drawable.draw(canvas)
                                bmp
                            }
                            val scaledBitmap = Bitmap.createScaledBitmap(bitmap, 96, 96, true)
                            val outputStream = ByteArrayOutputStream()
                            scaledBitmap.compress(Bitmap.CompressFormat.PNG, 100, outputStream)
                            val byteArray = outputStream.toByteArray()
                            base64Icon = Base64.encodeToString(byteArray, Base64.NO_WRAP)
                        } catch (e: Exception) {
                        }

                        appsList.add(
                            mapOf(
                                "name" to appName,
                                "packageName" to app.packageName,
                                "icon" to base64Icon
                            )
                        )
                    }
                }
                promise.resolve(appsList)
            }
        }

        Function("scheduleRoutineAlarm") { routineId: Int, triggerAtMillis: Double, durationMs: Double, isStrict: Boolean, blockedApps: List<String>, daysOfWeek: String, startTime: String, endTime: String ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                val intent = Intent(context, RoutineReceiver::class.java).apply {
                    putExtra("routineId", routineId)
                    putExtra("durationMs", durationMs)
                    putExtra("isStrict", isStrict)
                    putStringArrayListExtra("blockedApps", ArrayList(blockedApps))
                    putExtra("daysOfWeek", daysOfWeek)
                    putExtra("startTime", startTime)
                    putExtra("endTime", endTime)
                }
                val pendingIntent = PendingIntent.getBroadcast(
                    context,
                    routineId,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )

                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !alarmManager.canScheduleExactAlarms()) {
                        alarmManager.setAndAllowWhileIdle(
                            AlarmManager.RTC_WAKEUP,
                            triggerAtMillis.toLong(),
                            pendingIntent
                        )
                    } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        alarmManager.setExactAndAllowWhileIdle(
                            AlarmManager.RTC_WAKEUP,
                            triggerAtMillis.toLong(),
                            pendingIntent
                        )
                    } else {
                        alarmManager.setExact(
                            AlarmManager.RTC_WAKEUP,
                            triggerAtMillis.toLong(),
                            pendingIntent
                        )
                    }
                } catch (e: Exception) {
                    try {
                        alarmManager.setAndAllowWhileIdle(
                            AlarmManager.RTC_WAKEUP,
                            triggerAtMillis.toLong(),
                            pendingIntent
                        )
                    } catch (inner: Exception) {
                        Log.e("FocusBlocker", "Complete failure scheduling routine alarm for id=$routineId", inner)
                    }
                }
            }
        }

        Function("cancelRoutineAlarm") { routineId: Int ->
            val context = appContext.reactContext
            if (context != null) {
                val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                val intent = Intent(context, RoutineReceiver::class.java)
                val pendingIntent = PendingIntent.getBroadcast(
                    context,
                    routineId,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                alarmManager.cancel(pendingIntent)
            }
        }

        AsyncFunction("showTimePicker") { initialHour: Int, initialMinute: Int, is24Hour: Boolean, promise: expo.modules.kotlin.Promise ->
            val activity = appContext.currentActivity
            if (activity == null) {
                promise.reject("ERR_NO_ACTIVITY", "Current activity is null", null)
                return@AsyncFunction
            }
            activity.runOnUiThread {
                val dialog = TimePickerDialog(
                    activity,
                    { _, hourOfDay, minute ->
                        promise.resolve(
                            mapOf(
                                "hour" to hourOfDay,
                                "minute" to minute
                            )
                        )
                    },
                    initialHour,
                    initialMinute,
                    is24Hour
                )
                dialog.setOnCancelListener {
                    promise.resolve(null)
                }
                dialog.show()
            }
        }

        AsyncFunction("getPendingCompletedSession") { promise: expo.modules.kotlin.Promise ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                val duration = prefs.getLong("completed_duration", -1L)
                if (duration != -1L) {
                    val isStrict = prefs.getBoolean("completed_isStrict", false)
                    val endTime = prefs.getLong("completed_endTime", -1L)
                    val startTime = prefs.getLong("completed_startTime", -1L)
                    val hasTarget = prefs.contains("completed_targetDurationMs")
                    val targetDurationMs = prefs.getLong("completed_targetDurationMs", -1L)
                    val result = mutableMapOf<String, Any>(
                        "durationSeconds" to duration.toDouble(),
                        "isStrict" to isStrict,
                        "endTime" to endTime.toDouble()
                    )
                    if (startTime > 0L) {
                        result["startTime"] = startTime.toDouble()
                    }
                    if (hasTarget) {
                        result["targetDurationMs"] = targetDurationMs.toDouble()
                    }
                    promise.resolve(result)
                    return@AsyncFunction
                }
            }
            promise.resolve(null)
        }

        AsyncFunction("clearCompletedSession") { promise: expo.modules.kotlin.Promise ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit()
                    .remove("completed_duration")
                    .remove("completed_isStrict")
                    .remove("completed_endTime")
                    .remove("completed_startTime")
                    .remove("completed_targetDurationMs")
                    .apply()
            }
            promise.resolve(null)
        }

        AsyncFunction("claimCompletedSession") { promise: expo.modules.kotlin.Promise ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                val duration = prefs.getLong("completed_duration", -1L)
                if (duration != -1L) {
                    val isStrict = prefs.getBoolean("completed_isStrict", false)
                    val endTime = prefs.getLong("completed_endTime", -1L)
                    val startTime = prefs.getLong("completed_startTime", -1L)
                    val hasTarget = prefs.contains("completed_targetDurationMs")
                    val targetDurationMs = prefs.getLong("completed_targetDurationMs", -1L)
                    prefs.edit()
                        .remove("completed_duration")
                        .remove("completed_isStrict")
                        .remove("completed_endTime")
                        .remove("completed_startTime")
                        .remove("completed_targetDurationMs")
                        .apply()
                    val result = mutableMapOf<String, Any>(
                        "durationSeconds" to duration.toDouble(),
                        "isStrict" to isStrict,
                        "endTime" to endTime.toDouble()
                    )
                    if (startTime > 0L) {
                        result["startTime"] = startTime.toDouble()
                    }
                    if (hasTarget) {
                        result["targetDurationMs"] = targetDurationMs.toDouble()
                    }
                    promise.resolve(result)
                    return@AsyncFunction
                }
            }
            promise.resolve(null)
        }

        Function("sendNotification") { title: String, message: String, deepLink: String? ->
            val context = appContext.reactContext ?: return@Function
            sendNotification(context, title, message, deepLink)
        }

        Function("isDynamicColorSupported") {
            return@Function Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
        }

        Function("getDynamicColors") {
            val context = appContext.reactContext ?: return@Function null
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return@Function null

            try {
                fun hex(resId: Int): String =
                    String.format("#%06X", 0xFFFFFF and context.getColor(resId))

                fun blend(fromRes: Int, toRes: Int, ratio: Float): String {
                    val c = ColorUtils.blendARGB(context.getColor(fromRes), context.getColor(toRes), ratio)
                    return String.format("#%06X", 0xFFFFFF and c)
                }

                val hasM3Surfaces = Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE

                val lightBackground = if (hasM3Surfaces) hex(android.R.color.system_surface_dim_light)
                else blend(android.R.color.system_neutral1_100, android.R.color.system_neutral1_200, 0.3f)
                val lightSurface = if (hasM3Surfaces) hex(android.R.color.system_surface_container_high_light)
                else blend(android.R.color.system_neutral1_50, android.R.color.system_neutral1_100, 0.6f)
                val lightSurfaceElevated = if (hasM3Surfaces) hex(android.R.color.system_surface_container_lowest_light)
                else hex(android.R.color.system_neutral1_0)

                val darkBackground = if (hasM3Surfaces) hex(android.R.color.system_surface_dark)
                else blend(android.R.color.system_neutral1_1000, android.R.color.system_neutral1_900, 0.6f)
                val darkSurface = if (hasM3Surfaces) hex(android.R.color.system_surface_container_dark)
                else blend(android.R.color.system_neutral1_900, android.R.color.system_neutral1_800, 0.2f)
                val darkSurfaceElevated = if (hasM3Surfaces) hex(android.R.color.system_surface_container_high_dark)
                else blend(android.R.color.system_neutral1_900, android.R.color.system_neutral1_800, 0.7f)

                return@Function mapOf(
                    "accent" to hex(android.R.color.system_accent1_700),
                    "accentMuted" to hex(android.R.color.system_accent1_100),

                    "lightAccent" to hex(android.R.color.system_accent1_700),
                    "lightAccentMuted" to hex(android.R.color.system_accent1_100),

                    "darkAccent" to hex(android.R.color.system_accent1_200),
                    "darkAccentMuted" to hex(android.R.color.system_accent1_700),

                    "lightBackground" to lightBackground,
                    "lightSurface" to lightSurface,
                    "lightSurfaceElevated" to lightSurfaceElevated,
                    "lightBorder" to hex(android.R.color.system_neutral2_200),

                    "darkBackground" to darkBackground,
                    "darkSurface" to darkSurface,
                    "darkSurfaceElevated" to darkSurfaceElevated,
                    "darkBorder" to hex(android.R.color.system_neutral2_700)
                )
            } catch (e: Exception) {
                return@Function null
            }
        }

        Function("syncWidgetState") { snapshotJson: String ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                LockoutWidgetUpdater.updateFromJs(context, snapshotJson)
            }
        }

        Function("refreshWidgets") {
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                LockoutWidgetUpdater.refreshAll(context)
            }
        }

        Function("setStreakReminderEnabled") { enabled: Boolean, hour: Int, minute: Int ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit()
                    .putBoolean("streakReminderEnabled", enabled)
                    .putInt("streakReminderHour", hour)
                    .putInt("streakReminderMinute", minute)
                    .apply()

                if (enabled) {
                    StreakReminderReceiver.scheduleNext(context, hour, minute)
                } else {
                    StreakReminderReceiver.cancel(context)
                }
            }
        }

        Function("setDefaultTimerMinutes") { minutes: Int ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null && minutes > 0) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit().putInt("defaultTimerMinutes", minutes).apply()
                LockoutQuickSettingsTile.requestTileUpdate(context)
            }
        }

        Function("getTileDurationMinutes") {
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                return@Function prefs.getInt("tileDurationMinutes", 0)
            }
            return@Function 0
        }

        Function("setTileDurationMinutes") { minutes: Int ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null && (minutes == 0 || minutes == -1 || minutes > 0)) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit().putInt("tileDurationMinutes", minutes).apply()
                LockoutQuickSettingsTile.requestTileUpdate(context)
            }
        }

        Function("getTileStrictMode") {
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                return@Function prefs.getBoolean("tileStrictMode", false)
            }
            return@Function false
        }

        Function("setTileStrictMode") { enabled: Boolean ->
            val context = appContext.reactContext ?: appContext.currentActivity?.applicationContext
            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit().putBoolean("tileStrictMode", enabled).apply()
                LockoutQuickSettingsTile.requestTileUpdate(context)
            }
        }

        AsyncFunction("requestAddTile") { promise: expo.modules.kotlin.Promise ->
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                promise.resolve("unavailable")
                return@AsyncFunction
            }
            val activity = appContext.currentActivity
            if (activity == null) {
                promise.resolve("unavailable")
                return@AsyncFunction
            }
            val statusBarManager = activity.getSystemService(android.app.StatusBarManager::class.java)
            if (statusBarManager == null) {
                promise.resolve("unavailable")
                return@AsyncFunction
            }

            val settled = java.util.concurrent.atomic.AtomicBoolean(false)
            try {
                val componentName = android.content.ComponentName(
                    activity.packageName,
                    LockoutQuickSettingsTile::class.java.name
                )
                val icon = android.graphics.drawable.Icon.createWithResource(
                    activity,
                    R.drawable.ic_lockout_tile
                )
                statusBarManager.requestAddTileService(
                    componentName,
                    activity.getString(R.string.lockout_tile_label),
                    icon,
                    ContextCompat.getMainExecutor(activity)
                ) { resultCode ->
                    if (!settled.compareAndSet(false, true)) return@requestAddTileService
                    val status = when (resultCode) {
                        android.app.StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ADDED -> "added"
                        android.app.StatusBarManager.TILE_ADD_REQUEST_RESULT_TILE_ALREADY_ADDED -> "already_added"
                        else -> "unavailable"
                    }
                    promise.resolve(status)
                }
            } catch (e: Exception) {
                Log.w("FocusBlocker", "Failed requesting add Quick Settings tile", e)
                if (settled.compareAndSet(false, true)) {
                    promise.resolve("failed")
                }
            }
        }

    }

    companion object {
        private const val CHANNEL_ID = "FocusBlockerChannel_V2"
        private const val MISSING_PERMISSION_NOTIFICATION_ID = 402

        fun hasUsageAccess(context: Context): Boolean {
            val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
            val mode = appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                android.os.Process.myUid(),
                context.packageName
            )
            return mode == AppOpsManager.MODE_ALLOWED
        }

        fun hasOverlayAccess(context: Context): Boolean {
            return Settings.canDrawOverlays(context)
        }

        fun hasBatteryExemption(context: Context): Boolean {
            val powerManager = context.getSystemService(Context.POWER_SERVICE) as android.os.PowerManager
            return powerManager.isIgnoringBatteryOptimizations(context.packageName)
        }

        fun hasExactAlarmAccess(context: Context): Boolean {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                return alarmManager.canScheduleExactAlarms()
            }
            return true
        }

        fun hasNotificationAccess(context: Context): Boolean {
            val notificationsEnabled =
                androidx.core.app.NotificationManagerCompat.from(context).areNotificationsEnabled()
            if (!notificationsEnabled) return false

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                return ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
            }
            return true
        }

        fun hasBlockingPermissions(context: Context): Boolean {
            return hasUsageAccess(context) && hasOverlayAccess(context)
        }

        fun getMissingPermissions(context: Context): List<String> {
            val missing = mutableListOf<String>()
            if (!hasUsageAccess(context)) missing.add("Usage Access")
            if (!hasOverlayAccess(context)) missing.add("Display over other apps")
            if (!hasBatteryExemption(context)) missing.add("Battery optimization")
            if (!hasExactAlarmAccess(context)) missing.add("Alarms & reminders")
            return missing
        }

        fun notifyIfPermissionsMissing(context: Context, fromRoutine: Boolean = false): Boolean {
            val missing = getMissingPermissions(context)
            if (missing.isEmpty()) return false

            val listText = missing.joinToString(", ")
            val blockingBroken = fromRoutine && !hasBlockingPermissions(context)
            val title = if (blockingBroken) {
                "Routine couldn't start"
            } else {
                "Lockout permission missing"
            }
            val message = if (blockingBroken) {
                "Required permission turned off: $listText. Tap to open Lockout and restore it."
            } else {
                "Missing permission: $listText. Tap to open Lockout so routines and blocking keep working."
            }

            sendNotification(
                context = context,
                title = title,
                message = message,
                deepLink = "lockout://",
                notificationId = MISSING_PERMISSION_NOTIFICATION_ID
            )
            return true
        }

        fun sendNotification(
            context: Context,
            title: String,
            message: String,
            deepLink: String? = null,
            notificationId: Int? = null
        ) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                val granted = ContextCompat.checkSelfPermission(
                    context,
                    Manifest.permission.POST_NOTIFICATIONS
                ) == PackageManager.PERMISSION_GRANTED
                if (!granted) return
            }

            val notificationManager =
                context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val channel = NotificationChannel(
                    CHANNEL_ID,
                    "Focus Reminders & Status",
                    NotificationManager.IMPORTANCE_DEFAULT
                )
                notificationManager.createNotificationChannel(channel)
            }

            val uri = if (!deepLink.isNullOrBlank()) {
                if (deepLink.startsWith("/")) {
                    android.net.Uri.parse("lockout://" + deepLink.removePrefix("/"))
                } else {
                    android.net.Uri.parse(deepLink)
                }
            } else null

            val intent = if (uri != null) {
                Intent(Intent.ACTION_VIEW, uri).apply {
                    setPackage(context.packageName)
                    flags =
                        Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
                }
            } else {
                context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
                    flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
                }
            } ?: return

            val id = notificationId ?: (System.currentTimeMillis() % Int.MAX_VALUE).toInt()
            val pendingIntent = PendingIntent.getActivity(
                context,
                id,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                android.app.Notification.Builder(context, CHANNEL_ID)
            } else {
                @Suppress("DEPRECATION")
                android.app.Notification.Builder(context)
            }
                .setContentTitle(title)
                .setContentText(message)
                .setStyle(android.app.Notification.BigTextStyle().bigText(message))
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentIntent(pendingIntent)
                .setAutoCancel(true)
                .build()

            notificationManager.notify(id, notification)
        }


    }
}
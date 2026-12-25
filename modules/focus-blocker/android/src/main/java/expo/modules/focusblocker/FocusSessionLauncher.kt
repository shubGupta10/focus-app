package expo.modules.focusblocker

import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.database.sqlite.SQLiteDatabase
import android.util.Log
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import java.io.File

internal sealed class TileLaunchResult {
    object Started : TileLaunchResult()
    object Restoring : TileLaunchResult()
    object AlreadyActive : TileLaunchResult()
    object MissingApps : TileLaunchResult()
    object MissingPermissions : TileLaunchResult()
    object FallbackOpenApp : TileLaunchResult()
}

internal object FocusSessionLauncher {
    private const val TAG = "FocusSessionLauncher"
    private const val PREFS_NAME = "FocusBlockerState"

    fun resolveDurationMinutes(context: Context): Int {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val tilePreset = prefs.getInt("tileDurationMinutes", 0)
        if (tilePreset == -1 || tilePreset > 0) {
            return tilePreset
        }
        val defaultMinutes = prefs.getInt("defaultTimerMinutes", 25)
        return if (defaultMinutes == -1 || defaultMinutes > 0) defaultMinutes else 25
    }

    fun isStrictEnabled(context: Context): Boolean {
        if (resolveDurationMinutes(context) <= 0) return false
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        return prefs.getBoolean("tileStrictMode", false)
    }

    private fun readSelectedApps(context: Context, prefs: SharedPreferences): List<String> {
        val expoDb = File(File(context.filesDir, "SQLite"), "focus.db")
        val dbFile = if (expoDb.exists()) expoDb else context.getDatabasePath("focus.db")

        if (dbFile.exists()) {
            var db: SQLiteDatabase? = null
            try {
                db = SQLiteDatabase.openDatabase(dbFile.path, null, SQLiteDatabase.OPEN_READONLY)
                val apps = mutableListOf<String>()
                db.rawQuery("SELECT package_name FROM selected_apps", null).use { cursor ->
                    while (cursor.moveToNext()) {
                        val pkg = cursor.getString(0)?.trim().orEmpty()
                        if (pkg.isNotEmpty()) {
                            apps.add(pkg)
                        }
                    }
                }
                return apps
            } catch (e: Exception) {
                Log.w(TAG, "Failed reading selected_apps from SQLite, falling back to prefs", e)
            } finally {
                db?.close()
            }
        }

        val savedApps = prefs.getString("customBlockedApps", "") ?: ""
        return savedApps.split(",").map { it.trim() }.filter { it.isNotEmpty() }
    }

    fun startFromTile(context: Context): TileLaunchResult {
        if (FocusService.isServiceActive) {
            return TileLaunchResult.AlreadyActive
        }

        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val savedStartTime = prefs.getLong("activeStartTime", -1L)
        if (savedStartTime > 0L) {
            val now = System.currentTimeMillis()
            val savedEndTime = prefs.getLong("activeEndTime", -1L)
            val expired = (savedEndTime > 0L && now >= savedEndTime) ||
                (savedEndTime == -1L && now - savedStartTime >= 24 * 60 * 60 * 1000L)
            if (
                !expired && (
                    !FocusBlockerModule.hasUsageAccess(context) ||
                    !FocusBlockerModule.hasOverlayAccess(context) ||
                    !FocusBlockerModule.hasBatteryExemption(context) ||
                    !FocusBlockerModule.hasNotificationAccess(context)
                )
            ) {
                return TileLaunchResult.MissingPermissions
            }
            return try {
                val restoreIntent = Intent(context, FocusService::class.java).apply {
                    action = FocusService.ACTION_RESTORE_SESSION
                }
                ContextCompat.startForegroundService(context, restoreIntent)
                TileLaunchResult.Restoring
            } catch (e: Exception) {
                Log.e(TAG, "Failed to restore FocusService from tile", e)
                TileLaunchResult.FallbackOpenApp
            }
        }

        val blockedApps = readSelectedApps(context, prefs)
        if (blockedApps.isEmpty()) {
            return TileLaunchResult.MissingApps
        }

        if (
            !FocusBlockerModule.hasUsageAccess(context) ||
            !FocusBlockerModule.hasOverlayAccess(context) ||
            !FocusBlockerModule.hasBatteryExemption(context) ||
            !FocusBlockerModule.hasNotificationAccess(context)
        ) {
            return TileLaunchResult.MissingPermissions
        }

        val durationMinutes = resolveDurationMinutes(context)
        val durationMs = if (durationMinutes == -1) -1.0 else durationMinutes * 60_000.0
        val targetDurationMs = if (durationMinutes == -1) -1L else durationMinutes * 60_000L
        val isStrict = isStrictEnabled(context)

        val appsToBlock = if (isStrict) {
            val strictSystemApps = listOf(
                "com.android.settings",
                "com.android.vending",
                "com.google.android.packageinstaller"
            )
            (blockedApps + strictSystemApps).distinct()
        } else {
            blockedApps
        }

        val hasListenerPermission = NotificationManagerCompat
            .getEnabledListenerPackages(context)
            .contains(context.packageName)
        val silenceNotification =
            prefs.getBoolean("silenceNotifications", false) && hasListenerPermission

        val serviceIntent = Intent(context, FocusService::class.java).apply {
            putStringArrayListExtra("customBlockedApps", ArrayList(appsToBlock))
            putExtra("durationMs", durationMs)
            putExtra("isStrict", isStrict)
            putExtra("silenceNotifications", silenceNotification)
            putExtra("sessionOrigin", "tile")
            putExtra("sessionTargetDurationMs", targetDurationMs)
        }

        return try {
            ContextCompat.startForegroundService(context, serviceIntent)
            TileLaunchResult.Started
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start FocusService from tile", e)
            TileLaunchResult.FallbackOpenApp
        }
    }
}
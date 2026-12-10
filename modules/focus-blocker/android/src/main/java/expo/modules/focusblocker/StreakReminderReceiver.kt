package expo.modules.focusblocker

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.database.sqlite.SQLiteDatabase
import android.os.Build
import android.util.Log
import java.io.File
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

class StreakReminderReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (!prefs.getBoolean(KEY_ENABLED, true)) {
            return
        }

        val hour = prefs.getInt(KEY_HOUR, DEFAULT_HOUR)
        val minute = prefs.getInt(KEY_MINUTE, DEFAULT_MINUTE)

        // Schedule tomorrow's check right away so the daily cadence stays intact.
        scheduleNext(context, hour, minute)

        val currentStreak = readEligibleStreakForReminder(context) ?: return
        FocusBlockerModule.sendNotification(
            context = context,
            title = "Keep your $currentStreak-day streak alive",
            message = "Complete one quick focus session before midnight to protect today's streak.",
            deepLink = "lockout://streak",
            notificationId = NOTIFICATION_ID
        )
    }

    private fun readEligibleStreakForReminder(context: Context): Int? {
        val expoDb = File(File(context.filesDir, "SQLite"), "focus.db")
        val dbFile = if (expoDb.exists()) expoDb else context.getDatabasePath("focus.db")
        if (!dbFile.exists()) {
            return null
        }

        var db: SQLiteDatabase? = null
        try {
            db = SQLiteDatabase.openDatabase(dbFile.path, null, SQLiteDatabase.OPEN_READONLY)

            val settingCursor = db.rawQuery(
                "SELECT value FROM settings WHERE key = ?",
                arrayOf("streak_reminder_enabled")
            )
            settingCursor.use { cursor ->
                if (cursor.moveToFirst() && cursor.getString(0) == "false") {
                    return null
                }
            }

            val statsCursor = db.rawQuery(
                "SELECT current_streak, last_active_date FROM user_stats WHERE id = 1",
                null
            )
            statsCursor.use { cursor ->
                if (!cursor.moveToFirst()) {
                    return null
                }
                val currentStreak = cursor.getInt(0)
                val lastActiveDate = cursor.getString(1) ?: ""
                if (currentStreak <= 0 || lastActiveDate.isBlank()) {
                    return null
                }

                val yesterday = Calendar.getInstance().apply {
                    add(Calendar.DAY_OF_YEAR, -1)
                }
                val yesterdayStr = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(yesterday.time)

                // Notify only if the user still has an active streak from yesterday and hasn't focused today.
                if (lastActiveDate == yesterdayStr) {
                    return currentStreak
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed reading streak status for reminder", e)
        } finally {
            db?.close()
        }

        return null
    }

    companion object {
        private const val TAG = "StreakReminderReceiver"
        private const val ACTION_STREAK_REMINDER = "expo.modules.focusblocker.ACTION_STREAK_REMINDER"
        private const val PREFS_NAME = "FocusBlockerState"
        private const val KEY_ENABLED = "streakReminderEnabled"
        private const val KEY_HOUR = "streakReminderHour"
        private const val KEY_MINUTE = "streakReminderMinute"
        private const val DEFAULT_HOUR = 20
        private const val DEFAULT_MINUTE = 0
        private const val REQUEST_CODE = 9001
        private const val NOTIFICATION_ID = 401

        private fun buildAlarmPendingIntent(context: Context): PendingIntent {
            val intent = Intent(context, StreakReminderReceiver::class.java).apply {
                action = ACTION_STREAK_REMINDER
            }
            return PendingIntent.getBroadcast(
                context,
                REQUEST_CODE,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }

        fun scheduleNext(context: Context, hour: Int = DEFAULT_HOUR, minute: Int = DEFAULT_MINUTE) {
            try {
                val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                val now = Calendar.getInstance()
                val target = Calendar.getInstance().apply {
                    set(Calendar.HOUR_OF_DAY, hour.coerceIn(0, 23))
                    set(Calendar.MINUTE, minute.coerceIn(0, 59))
                    set(Calendar.SECOND, 0)
                    set(Calendar.MILLISECOND, 0)
                }

                if (target.timeInMillis <= now.timeInMillis + 60_000L) {
                    target.add(Calendar.DAY_OF_YEAR, 1)
                }

                val pendingIntent = buildAlarmPendingIntent(context)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    alarmManager.setAndAllowWhileIdle(
                        AlarmManager.RTC_WAKEUP,
                        target.timeInMillis,
                        pendingIntent
                    )
                } else {
                    alarmManager.set(
                        AlarmManager.RTC_WAKEUP,
                        target.timeInMillis,
                        pendingIntent
                    )
                }
            } catch (e: Exception) {
                Log.e(TAG, "Failed scheduling streak reminder alarm", e)
            }
        }

        fun cancel(context: Context) {
            try {
                val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                alarmManager.cancel(buildAlarmPendingIntent(context))
            } catch (e: Exception) {
                Log.e(TAG, "Failed canceling streak reminder alarm", e)
            }
        }
    }
}

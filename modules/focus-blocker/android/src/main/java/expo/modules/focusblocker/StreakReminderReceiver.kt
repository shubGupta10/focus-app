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
import android.content.SharedPreferences
import java.util.Date

class StreakReminderReceiver : BroadcastReceiver() {

    private data class ReminderPayload(val streak: Int, val language: String)

    override fun onReceive(context: Context, intent: Intent) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (!prefs.getBoolean(KEY_ENABLED, true)) {
            return
        }

        val hour = prefs.getInt(KEY_HOUR, DEFAULT_HOUR)
        val minute = prefs.getInt(KEY_MINUTE, DEFAULT_MINUTE)

        // Schedule tomorrow's check right away so the daily cadence stays intact.
        scheduleNext(context, hour, minute)

        if (FocusService.isServiceActive || hasPendingCompletedSessionToday(prefs)) {
            return
        }

        val payload = readEligibleStreakForReminder(context) ?: return
        val (title, message) = buildLocalizedReminderCopy(payload.streak, payload.language)
        FocusBlockerModule.sendNotification(
            context = context,
            title = title,
            message = message,
            deepLink = "lockout://streak",
            notificationId = NOTIFICATION_ID
        )
    }

    private fun resolveLanguageCode(storedPref: String?): String {
        if (!storedPref.isNullOrBlank() && storedPref != "system") {
            return storedPref
        }
        val sysLang = Locale.getDefault().language
        return if (sysLang == "pt") "pt-BR" else sysLang
    }

    private fun buildLocalizedReminderCopy(streak: Int, language: String): Pair<String, String> {
        return when (language) {
            "hi" -> Pair(
                "अपनी $streak दिन की स्ट्रीक बचाएं",
                "आज की स्ट्रीक सुरक्षित रखने के लिए आधी रात से पहले एक छोटा ध्यान सत्र पूरा करें।"
            )
            "bn" -> Pair(
                "আপনার $streak দিনের স্ট্রিক ধরে রাখুন",
                "আজকের স্ট্রিক সুরক্ষিত রাখতে মধ্যরাতের আগে একটি ছোট মনোযোগ পর্ব সম্পন্ন করুন।"
            )
            "ta" -> Pair(
                "உங்கள் $streak நாள் தொடர்ச்சியைக் காக்கவும்",
                "இன்றைய தொடர்ச்சியைப் பாதுகாக்க நள்ளிரவுக்கு முன் ஒரு சிறிய கவன அமர்வை முடிக்கவும்."
            )
            "es" -> Pair(
                "Mantén viva tu racha de $streak días",
                "Completa una sesión rápida de enfoque antes de medianoche para proteger tu racha de hoy."
            )
            "fr" -> Pair(
                "Gardez votre série de $streak jours intacte",
                "Complétez une courte session de concentration avant minuit pour protéger votre série du jour."
            )
            "de" -> Pair(
                "Halte deine $streak-Tage-Serie am Leben",
                "Schließe vor Mitternacht noch eine kurze Fokus-Sitzung ab, um deine heutige Serie zu schützen."
            )
            "nl" -> Pair(
                "Houd je reeks van $streak dagen in leven",
                "Voltooi voor middernacht nog een korte focussessie om je reeks van vandaag te beschermen."
            )
            "pt-BR" -> Pair(
                "Mantenha sua sequência de $streak dias",
                "Conclua uma sessão rápida de foco antes da meia-noite para proteger a sequência de hoje."
            )
            else -> Pair(
                "Keep your $streak-day streak alive",
                "Complete one quick focus session before midnight to protect today's streak."
            )
        }
    }

    private fun hasPendingCompletedSessionToday(prefs: SharedPreferences): Boolean {
        val completedDuration = prefs.getLong("completed_duration", -1L)
        val completedEndTime = prefs.getLong("completed_endTime", -1L)
        if (completedDuration <= 0L || completedEndTime <= 0L) {
            return false
        }

        val formatter = SimpleDateFormat("yyyy-MM-dd", Locale.US)
        val todayStr = formatter.format(Calendar.getInstance().time)
        val completedDateStr = formatter.format(Date(completedEndTime))
        return completedDateStr == todayStr
    }

    private fun readEligibleStreakForReminder(context: Context): ReminderPayload? {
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

            var storedLang: String? = null
            val langCursor = db.rawQuery(
                "SELECT value FROM settings WHERE key = ?",
                arrayOf("app_language")
            )
            langCursor.use { cursor ->
                if (cursor.moveToFirst()) {
                    storedLang = cursor.getString(0)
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
                    return ReminderPayload(currentStreak, resolveLanguageCode(storedLang))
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

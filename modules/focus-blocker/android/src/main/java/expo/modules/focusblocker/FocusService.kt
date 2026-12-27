package expo.modules.focusblocker

import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.RemoteViews
import android.widget.ScrollView
import android.widget.Space
import android.widget.TextView
import expo.modules.focusblocker.R

class FocusService : Service() {

    companion object {
        const val ACTION_RESTORE_SESSION = "expo.modules.focusblocker.RESTORE_SESSION"
        private const val MAX_ACTIVITY_STACK_SIZE = 16
        private const val LAUNCHER_GUARD_TIMEOUT_MS = 350L
        private const val INITIAL_HISTORY_WINDOW_MS = 24 * 60 * 60 * 1000L
        private const val EVENT_OVERLAP_MS = 5000L

        @Volatile
        var isServiceActive = false

        @Volatile
        var activeStartTime: Long = -1L

        @Volatile
        var activeEndTime: Long = -1L

        @Volatile
        var isStrictActive: Boolean = false

        @Volatile
        var breakStartTime: Long = 0L

        @Volatile
        var breakEndTime: Long = 0L

        @Volatile
        var breakDurationMs: Long = 0L

        @Volatile
        var breaksRemaining: Int = 1

        @Volatile
        var ignoreBlockingUntil: Long = 0L

        @Volatile
        var totalBreakMs: Long = 0L

        @Volatile
        var sessionOrigin: String = "app"

        @Volatile
        var sessionTargetDurationMs: Long = -1L
        private val dbExecutor = java.util.concurrent.Executors.newSingleThreadExecutor()
        var instance: FocusService? = null

        fun clearActiveSessionKeys(editor: SharedPreferences.Editor): SharedPreferences.Editor {
            return editor
                .remove("activeStartTime")
                .remove("activeEndTime")
                .remove("isStrictActive")
                .remove("breakStartTime")
                .remove("breakEndTime")
                .remove("breakDurationMs")
                .remove("breaksRemaining")
                .remove("totalBreakMs")
                .remove("sessionOrigin")
                .remove("sessionTargetDurationMs")
                .remove("activeBlockedApps")
        }

        fun clearActiveSessionPrefs(context: Context) {
            val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
            clearActiveSessionKeys(prefs.edit()).apply()
        }

        fun getAvailableBreaks(): List<Int> {
            val now = System.currentTimeMillis()
            if (!isServiceActive || isStrictActive || breaksRemaining <= 0 || breakEndTime > now) {
                return emptyList()
            }
            val currentEnd = activeEndTime
            val currentStart = activeStartTime
            val remainingMs = if (currentEnd > 0) currentEnd - now else -1L

            if (currentEnd != -1L && remainingMs < 5 * 60 * 1000L) {
                return emptyList()
            }

            val totalSessionMinutes = if (currentEnd > 0 && currentStart > 0) {
                ((currentEnd - currentStart - totalBreakMs) + 30000) / 60000
            } else {
                999L
            }

            val durations = listOf(5, 10, 20, 30)
            return durations.filter { mins ->
                if (currentEnd == -1L) return@filter true

                val isUnderSessionCap = mins <= (totalSessionMinutes - 10)
                val hasEnoughTimeRemaining = remainingMs >= (mins * 60 * 1000L)
                isUnderSessionCap && hasEnoughTimeRemaining
            }
        }

        fun startBreak(context: Context?, durationMinutes: Double): Boolean {
            val allowedDurations = setOf(5.0, 10.0, 20.0, 30.0)
            if (!allowedDurations.contains(durationMinutes)) return false

            val now = System.currentTimeMillis()
            if (!isServiceActive || isStrictActive || breaksRemaining <= 0 || breakEndTime > now) {
                return false
            }

            val breakMs = (durationMinutes * 60 * 1000).toLong()
            if (activeEndTime != -1L && (activeEndTime - now) < breakMs) {
                return false
            }

            breaksRemaining = 0
            breakStartTime = now
            breakEndTime = now + breakMs
            breakDurationMs = breakMs
            ignoreBlockingUntil = breakEndTime
            totalBreakMs += breakMs
            if (activeEndTime > 0) {
                activeEndTime += breakMs
                instance?.endTime = activeEndTime
            }

            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit()
                    .putLong("breakStartTime", breakStartTime)
                    .putLong("breakEndTime", breakEndTime)
                    .putLong("breakDurationMs", breakDurationMs)
                    .putInt("breaksRemaining", 0)
                    .putLong("totalBreakMs", totalBreakMs)
                    .putLong("activeEndTime", activeEndTime)
                    .apply()
            }

            instance?.updateForegroundNotification(
                isBreak = true,
                breakMinutes = durationMinutes.toInt()
            )
            instance?.hideBlockOverlay()
            instance?.syncWidgetsFromService(isFocusing = true)
            if (context != null) {
                LockoutQuickSettingsTile.requestTileUpdate(context)
            }
            return true
        }

        fun endBreak(context: Context?) {
            val now = System.currentTimeMillis()
            if (breakEndTime > now) {
                val unusedBreakMs = breakEndTime - now
                totalBreakMs = (totalBreakMs - unusedBreakMs).coerceAtLeast(0L)
                if (activeEndTime > 0) {
                    activeEndTime = (activeEndTime - unusedBreakMs).coerceAtLeast(now)
                    instance?.endTime = activeEndTime
                }
            }
            breakStartTime = 0L
            breakEndTime = 0L
            breakDurationMs = 0L
            ignoreBlockingUntil = 0L

            if (context != null) {
                val prefs = context.getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                prefs.edit()
                    .remove("breakStartTime")
                    .remove("breakEndTime")
                    .remove("breakDurationMs")
                    .putInt("breaksRemaining", breaksRemaining)
                    .putLong("totalBreakMs", totalBreakMs)
                    .putLong("activeEndTime", activeEndTime)
                    .apply()
            }

            instance?.updateForegroundNotification(isBreak = false)
            instance?.sendBreakEndedNotification()
            instance?.syncWidgetsFromService(isFocusing = true)
            if (context != null) {
                LockoutQuickSettingsTile.requestTileUpdate(context)
            }
        }
    }

    private val CHANNEL_ID = "FocusBlockerChannel_V2"
    private var isRunning = false

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    @Volatile
    private var isOverlayShowing = false

    private var endTime: Long = -1L

    @Volatile
    private var customBlockedApps: List<String> = emptyList()

    private val appLabelCache = mutableMapOf<String, String>()
    private var lastTitleText = ""
    private var lastSubtitleText = ""

    @Volatile
    private var currentForegroundPackage: String? = null

    private val foregroundLock = Any()
    private val activityStack = ArrayList<ActivityKey>()
    private var lastEventTimestamp: Long = -1L
    private var previousQueryEnd: Long = -1L
    private val seenEventsByTimestamp = HashMap<Long, HashSet<String>>()
    private var launcherGuardDeadline: Long = 0L

    private data class ActivityKey(
        val packageName: String,
        val className: String,
        val paused: Boolean = false
    )

    private data class ForegroundDecision(
        val topPackage: String?,
        val distractingPackage: String?,
        val deferHide: Boolean
    )

    @Volatile
    private var lastWidgetSyncTime: Long = 0L

    @Volatile
    private var widgetSessionFinishedSynced: Boolean = false

    @Volatile
    private var tileSessionFinishedSynced: Boolean = false

    @Volatile
    private var lastTileRemainingMinutes: Long = -1L

    private var cachedLauncherPackages: Set<String> = emptySet()
    private var lastLauncherCheckTime: Long = 0L

    private fun getLauncherPackages(): Set<String> {
        val packages = mutableSetOf<String>()
        try {
            val intent = Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_HOME)
            }
            val resolveInfos = packageManager.queryIntentActivities(intent, 0)
            for (info in resolveInfos) {
                info.activityInfo?.packageName?.let { packages.add(it) }
            }
        } catch (e: Exception) {
            Log.e("FocusBlocker", "Error getting launcher packages", e)
        }
        return packages
    }

    private fun refreshLauncherPackageCacheIfNeeded() {
        val now = System.currentTimeMillis()
        if (now - lastLauncherCheckTime > 30000 || cachedLauncherPackages.isEmpty()) {
            cachedLauncherPackages = getLauncherPackages()
            lastLauncherCheckTime = now
        }
    }

    private fun isLauncherPackage(pkg: String): Boolean {
        if (pkg.contains("launcher", ignoreCase = true)) return true
        return cachedLauncherPackages.contains(pkg)
    }

    private fun isPackageAllowedOrSystem(pkg: String): Boolean {
        if (pkg == packageName) return true
        if (pkg == "com.android.systemui") return true
        if (pkg == "android") return true
        return isLauncherPackage(pkg)
    }

    private fun normalizedClassName(className: String?): String {
        return className?.trim()?.takeIf { it.isNotEmpty() } ?: ""
    }

    private fun eventSignature(eventType: Int, packageName: String, className: String): String {
        return "$eventType|$packageName|$className"
    }

    private fun addResumedActivityLocked(packageName: String, className: String) {
        if (className.isNotEmpty()) {
            val placeholderIndex = activityStack.indexOfFirst {
                it.packageName == packageName && it.className.isEmpty()
            }
            if (placeholderIndex >= 0) {
                activityStack.removeAt(placeholderIndex)
            }
        }

        var index = activityStack.size - 1
        while (index >= 0) {
            if (activityStack[index].packageName == packageName && activityStack[index].className == className) {
                activityStack.removeAt(index)
            }
            index--
        }
        activityStack.add(ActivityKey(packageName, className))
        while (activityStack.size > MAX_ACTIVITY_STACK_SIZE) {
            activityStack.removeAt(0)
        }
    }

    private fun markPausedActivityLocked(packageName: String, className: String) {
        val index = if (className.isNotEmpty()) {
            activityStack.indexOfLast { it.packageName == packageName && it.className == className }
        } else {
            activityStack.indexOfLast { it.packageName == packageName }
        }
        if (index >= 0) {
            val key = activityStack[index]
            if (!key.paused) {
                activityStack[index] = key.copy(paused = true)
            }
        }
    }

    private fun removeStoppedActivityLocked(
        packageName: String,
        className: String,
        onlyPaused: Boolean
    ) {
        val index = if (className.isNotEmpty()) {
            activityStack.indexOfLast {
                it.packageName == packageName &&
                    it.className == className &&
                    (!onlyPaused || it.paused)
            }
        } else {
            activityStack.indexOfLast {
                it.packageName == packageName &&
                    (!onlyPaused || it.paused)
            }
        }
        if (index >= 0) {
            activityStack.removeAt(index)
        }
    }

    private fun applyUsageEventLocked(event: UsageEvents.Event) {
        val pkg = event.packageName ?: return
        if (pkg == "com.android.systemui" || pkg == "android") return

        val cls = normalizedClassName(event.className)
        val eventType = event.eventType
        when {
            eventType == UsageEvents.Event.MOVE_TO_FOREGROUND -> {
                addResumedActivityLocked(pkg, cls)
            }
            Build.VERSION.SDK_INT < Build.VERSION_CODES.Q &&
                eventType == UsageEvents.Event.MOVE_TO_BACKGROUND -> {
                removeStoppedActivityLocked(pkg, cls, onlyPaused = false)
            }
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
                eventType == UsageEvents.Event.ACTIVITY_PAUSED -> {
                markPausedActivityLocked(pkg, cls)
            }
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
                eventType == UsageEvents.Event.ACTIVITY_STOPPED -> {
                removeStoppedActivityLocked(pkg, cls, onlyPaused = true)
            }
        }
    }

    private fun markEventSeenLocked(eventTime: Long, signature: String) {
        val signatures = seenEventsByTimestamp[eventTime]
        if (signatures == null) {
            seenEventsByTimestamp[eventTime] = hashSetOf(signature)
        } else {
            signatures.add(signature)
        }
    }

    private fun pruneSeenEventsLocked(now: Long) {
        val cutoff = now - EVENT_OVERLAP_MS
        val iterator = seenEventsByTimestamp.entries.iterator()
        while (iterator.hasNext()) {
            if (iterator.next().key < cutoff) {
                iterator.remove()
            }
        }
    }

    private fun processHistoryBatchLocked(events: UsageEvents, now: Long) {
        val cutoff = now - EVENT_OVERLAP_MS
        val event = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val eventTime = event.timeStamp
            val pkg = event.packageName ?: ""
            val cls = normalizedClassName(event.className)
            if (eventTime > lastEventTimestamp) {
                lastEventTimestamp = eventTime
            }
            if (eventTime >= cutoff) {
                markEventSeenLocked(eventTime, eventSignature(event.eventType, pkg, cls))
            }
            applyUsageEventLocked(event)
        }
    }

    private fun processEventBatchLocked(events: UsageEvents, now: Long): Boolean {
        val event = UsageEvents.Event()
        while (events.hasNextEvent()) {
            events.getNextEvent(event)
            val eventTime = event.timeStamp
            val pkg = event.packageName ?: ""
            val cls = normalizedClassName(event.className)
            val signature = eventSignature(event.eventType, pkg, cls)
            val signaturesAtTime = seenEventsByTimestamp[eventTime]
            if (signaturesAtTime != null && signaturesAtTime.contains(signature)) continue

            if (eventTime < lastEventTimestamp) {
                return true
            }

            markEventSeenLocked(eventTime, signature)
            if (eventTime > lastEventTimestamp) {
                lastEventTimestamp = eventTime
            }
            applyUsageEventLocked(event)
        }

        previousQueryEnd = now
        pruneSeenEventsLocked(now)
        return false
    }

    private fun initializeForegroundState(usageStatsManager: UsageStatsManager, now: Long) {
        val events = try {
            usageStatsManager.queryEvents(now - INITIAL_HISTORY_WINDOW_MS, now)
        } catch (e: Exception) {
            Log.e("FocusBlocker", "Error querying initial usage events", e)
            null
        }

        synchronized(foregroundLock) {
            if (events == null) {
                val hasTrackingState = previousQueryEnd >= 0L ||
                    activityStack.isNotEmpty() ||
                    currentForegroundPackage != null
                if (!hasTrackingState) {
                    activityStack.add(ActivityKey(packageName, ""))
                    currentForegroundPackage = packageName
                }
                previousQueryEnd = -1L
                return
            }

            activityStack.clear()
            launcherGuardDeadline = 0L
            seenEventsByTimestamp.clear()
            lastEventTimestamp = -1L
            previousQueryEnd = now

            processHistoryBatchLocked(events, now)

            if (activityStack.isEmpty()) {
                activityStack.add(ActivityKey(packageName, ""))
            }

            currentForegroundPackage = activityStack.lastOrNull()?.packageName
        }
    }

    private fun applyLatestUsageEvents(usageStatsManager: UsageStatsManager, now: Long) {
        var shouldRebuild = false
        var queryStart = 0L
        synchronized(foregroundLock) {
            shouldRebuild = previousQueryEnd < 0L ||
                now < previousQueryEnd ||
                (lastEventTimestamp >= 0L && now < lastEventTimestamp)
            queryStart = (previousQueryEnd - EVENT_OVERLAP_MS).coerceAtLeast(0L)
        }

        if (shouldRebuild) {
            initializeForegroundState(usageStatsManager, now)
            return
        }

        val usageEvents = try {
            usageStatsManager.queryEvents(queryStart, now)
        } catch (e: Exception) {
            Log.e("FocusBlocker", "Error querying usage events in loop", e)
            return
        } ?: return

        val needsRebuild = synchronized(foregroundLock) {
            processEventBatchLocked(usageEvents, now)
        }
        if (needsRebuild) {
            initializeForegroundState(usageStatsManager, now)
        }
    }

    private fun evaluateForegroundState(now: Long): ForegroundDecision {
        refreshLauncherPackageCacheIfNeeded()
        return synchronized(foregroundLock) {
            val topPackage = activityStack.lastOrNull()?.packageName
            currentForegroundPackage = topPackage

            val isGracePeriod = now < ignoreBlockingUntil
            if (isGracePeriod || topPackage == null) {
                launcherGuardDeadline = 0L
                ForegroundDecision(topPackage, null, false)
            } else {
                val isAllowed = isPackageAllowedOrSystem(topPackage)
                val isMarkedToBlock = customBlockedApps.contains(topPackage)
                if (!isAllowed && isMarkedToBlock) {
                    launcherGuardDeadline = 0L
                    ForegroundDecision(topPackage, topPackage, false)
                } else {
                    val secondPackage = activityStack.getOrNull(activityStack.size - 2)?.packageName
                    val secondIsBlocked = secondPackage != null &&
                        customBlockedApps.contains(secondPackage) &&
                        !isPackageAllowedOrSystem(secondPackage)

                    if (isLauncherPackage(topPackage) && secondIsBlocked && isOverlayShowing) {
                        if (launcherGuardDeadline == 0L) {
                            launcherGuardDeadline = now + LAUNCHER_GUARD_TIMEOUT_MS
                        } else if (launcherGuardDeadline > 0L && now >= launcherGuardDeadline) {
                            launcherGuardDeadline = -1L
                        }
                        ForegroundDecision(topPackage, null, launcherGuardDeadline > 0L)
                    } else {
                        launcherGuardDeadline = 0L
                        ForegroundDecision(topPackage, null, false)
                    }
                }
            }
        }
    }

    private fun resetForegroundTracking(topPackage: String? = null) {
        synchronized(foregroundLock) {
            activityStack.clear()
            if (topPackage != null) {
                activityStack.add(ActivityKey(topPackage, ""))
            }
            currentForegroundPackage = topPackage
            launcherGuardDeadline = 0L
        }
    }

    private fun clearLauncherGuard() {
        synchronized(foregroundLock) {
            launcherGuardDeadline = 0L
        }
    }

    override fun onCreate() {
        super.onCreate()
        instance = this
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val prefs = getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
        val passedApps = intent?.getStringArrayListExtra("customBlockedApps")
        val isStrictParam = intent?.getBooleanExtra("isStrict", false)
        val durationMsParam = intent?.getDoubleExtra("durationMs", -1.0)
        val originParam = intent?.getStringExtra("sessionOrigin")
        val targetDurationParam = if (intent != null && intent.hasExtra("sessionTargetDurationMs")) {
            intent.getLongExtra("sessionTargetDurationMs", -1L)
        } else {
            null
        }

        val now = System.currentTimeMillis()
        val isSystemRestart = intent == null || intent.action == ACTION_RESTORE_SESSION

        if (isSystemRestart) {

            if (!prefs.contains("activeStartTime")) {
                val stopNotification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    Notification.Builder(this, CHANNEL_ID)
                        .setSmallIcon(android.R.drawable.ic_secure)
                        .build()
                } else {
                    Notification.Builder(this)
                        .setSmallIcon(android.R.drawable.ic_secure)
                        .build()
                }
                startForeground(1, stopNotification)
                stopSelf()
                return START_NOT_STICKY
            }
            activeStartTime = prefs.getLong("activeStartTime", now)
            activeEndTime = prefs.getLong("activeEndTime", -1L)
            isStrictActive = prefs.getBoolean("isStrictActive", false)
            breakStartTime = prefs.getLong("breakStartTime", 0L)
            breakEndTime = prefs.getLong("breakEndTime", 0L)
            breakDurationMs = prefs.getLong("breakDurationMs", 0L)
            breaksRemaining = prefs.getInt("breaksRemaining", 1)
            totalBreakMs = prefs.getLong("totalBreakMs", 0L)
            sessionOrigin = prefs.getString("sessionOrigin", "app") ?: "app"
            sessionTargetDurationMs = prefs.getLong("sessionTargetDurationMs", -1L)
            if (breakEndTime > now) {
                ignoreBlockingUntil = breakEndTime
            }
            endTime = activeEndTime

            val expiredCountdown = activeEndTime > 0L && now >= activeEndTime
            val expiredInfinite = activeEndTime == -1L && activeStartTime > 0L &&
                now - activeStartTime >= 24 * 60 * 60 * 1000L

            if (expiredCountdown || expiredInfinite) {
                Log.d("FocusBlocker", "Active session expired while device was off; not restoring")
                sendSessionEndNotification()

                val durationSeconds = when {
                    expiredCountdown && activeStartTime > 0L ->
                        ((activeEndTime - activeStartTime - totalBreakMs) / 1000L).coerceAtLeast(0L)
                    expiredInfinite && activeStartTime > 0L ->
                        ((now - activeStartTime - totalBreakMs) / 1000L).coerceIn(0L, 24 * 60 * 60L)
                    else -> 0L
                }
                val hasValidDuration = durationSeconds in 1L..(24 * 60 * 60L)
                if (!hasValidDuration) {
                    Log.e(
                        "FocusBlocker",
                        "Skipping completed session with invalid start time: start=$activeStartTime"
                    )
                }

                val editor = prefs.edit()
                if (hasValidDuration) {
                    editor.putLong("completed_duration", durationSeconds)
                        .putLong("completed_endTime", if (expiredCountdown) activeEndTime else now)
                        .putBoolean("completed_isStrict", isStrictActive)
                        .putLong("completed_startTime", activeStartTime)
                        .putLong("completed_targetDurationMs", sessionTargetDurationMs)
                }
                clearActiveSessionKeys(editor).apply()

                isServiceActive = false
                LockoutNotificationListener.clearSessionState()
                widgetSessionFinishedSynced = true
                tileSessionFinishedSynced = true
                syncWidgetsFromService(
                    isFocusing = false,
                    completedMinutesToAdd = if (hasValidDuration) (durationSeconds / 60L).toInt() else 0
                )
                LockoutQuickSettingsTile.requestTileUpdate(this)

                val stopNotification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    Notification.Builder(this, CHANNEL_ID)
                        .setSmallIcon(android.R.drawable.ic_secure)
                        .build()
                } else {
                    Notification.Builder(this)
                        .setSmallIcon(android.R.drawable.ic_secure)
                        .build()
                }
                startForeground(1, stopNotification)
                stopSelf()
                return START_NOT_STICKY
            }

            val savedApps = prefs.getString("activeBlockedApps", null)
                ?: prefs.getString("customBlockedApps", "")
                ?: ""
            customBlockedApps = if (savedApps.isNotEmpty()) savedApps.split(",") else emptyList()
            if (!prefs.contains("activeBlockedApps")) {
                prefs.edit().putString("activeBlockedApps", customBlockedApps.joinToString(",")).apply()
            }
        } else if (isServiceActive) {

            val incomingEndTime = if (durationMsParam != null && durationMsParam > 0) {
                now + durationMsParam.toLong()
            } else {
                -1L
            }

            if (endTime != -1L) {
                if (incomingEndTime == -1L || incomingEndTime > endTime) {
                    endTime = incomingEndTime
                    activeEndTime = incomingEndTime
                }
            }
            if (endTime == -1L) {
                sessionTargetDurationMs = -1L
            } else {
                val incomingTargetMs = targetDurationParam
                    ?: if (durationMsParam != null && durationMsParam > 0) durationMsParam.toLong() else -1L
                if (incomingTargetMs > sessionTargetDurationMs) {
                    sessionTargetDurationMs = incomingTargetMs
                }
            }

            if (passedApps != null && passedApps.isNotEmpty()) {
                customBlockedApps = (customBlockedApps + passedApps).distinct()
            }

            if (isStrictParam == true) {
                isStrictActive = true
            }

            prefs.edit()
                .putString("activeBlockedApps", customBlockedApps.joinToString(","))
                .putLong("activeEndTime", activeEndTime)
                .putBoolean("isStrictActive", isStrictActive)
                .putString("sessionOrigin", sessionOrigin)
                .putLong("sessionTargetDurationMs", sessionTargetDurationMs)
                .apply()
        } else {
            if (passedApps != null && passedApps.isNotEmpty()) {
                customBlockedApps = passedApps.toList()
            } else {
                val savedApps = prefs.getString("customBlockedApps", "") ?: ""
                customBlockedApps = if (savedApps.isNotEmpty()) savedApps.split(",") else emptyList()
            }

            if (durationMsParam != null && durationMsParam > 0) {
                endTime = now + durationMsParam.toLong()
            } else {
                endTime = -1L
            }
            activeStartTime = now
            activeEndTime = endTime
            isStrictActive = isStrictParam ?: false
            breakStartTime = 0L
            breakEndTime = 0L
            breakDurationMs = 0L
            breaksRemaining = 1
            totalBreakMs = 0L
            ignoreBlockingUntil = 0L
            sessionOrigin = originParam?.takeIf { it.isNotBlank() } ?: "app"
            sessionTargetDurationMs = targetDurationParam
                ?: if (durationMsParam != null && durationMsParam > 0) durationMsParam.toLong() else -1L

            prefs.edit()
                .putString("activeBlockedApps", customBlockedApps.joinToString(","))
                .putLong("activeStartTime", activeStartTime)
                .putLong("activeEndTime", activeEndTime)
                .putBoolean("isStrictActive", isStrictActive)
                .putLong("breakStartTime", 0L)
                .putLong("breakEndTime", 0L)
                .putLong("breakDurationMs", 0L)
                .putInt("breaksRemaining", 1)
                .putLong("totalBreakMs", 0L)
                .putString("sessionOrigin", sessionOrigin)
                .putLong("sessionTargetDurationMs", sessionTargetDurationMs)
                .apply()
        }

        Log.d(
            "FocusBlocker",
            "[Native] onStartCommand active session apps: ${customBlockedApps.size}, endTime: $endTime, isStrict: $isStrictActive"
        )

        val hasListenerPermission = androidx.core.app.NotificationManagerCompat
            .getEnabledListenerPackages(this)
            .contains(packageName)

        val silencePref = if (intent != null && intent.hasExtra("silenceNotifications")) {
            val s = intent.getBooleanExtra("silenceNotifications", false)
            prefs.edit().putBoolean("silenceNotifications", s).apply()
            s
        } else {
            prefs.getBoolean("silenceNotifications", false)
        }

        val silenceNotification = silencePref && hasListenerPermission

        LockoutNotificationListener.updateSessionState(silenceNotification, customBlockedApps)

        isServiceActive = true
        lastWidgetSyncTime = 0L
        LockoutWidgetUpdater.resetSignatureCache()
        widgetSessionFinishedSynced = false
        tileSessionFinishedSynced = false
        lastTileRemainingMinutes = if (activeEndTime > now) {
            ((activeEndTime - now + 59_999L) / 60_000L).coerceAtLeast(1L)
        } else {
            -1L
        }

        if (!isRunning) {
            isRunning = true

            val isInitialBreak = breakEndTime > now
            val initialBreakMinutes = if (isInitialBreak) ((breakEndTime - now) / 60000).toInt() else 0
            val notification = buildForegroundNotification(isInitialBreak, initialBreakMinutes)

            startForeground(1, notification)
            syncWidgetsFromService(isFocusing = true)
            lastWidgetSyncTime = System.currentTimeMillis()
            startMonitoringLoop()
        } else {
            syncWidgetsFromService(isFocusing = true)
            lastWidgetSyncTime = System.currentTimeMillis()
        }
        LockoutQuickSettingsTile.requestTileUpdate(this)
        return START_STICKY
    }

    private fun startMonitoringLoop() {
        Thread {
            val usageStatsManager = getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
            val powerManager = getSystemService(Context.POWER_SERVICE) as? PowerManager
            val keyguardManager = getSystemService(Context.KEYGUARD_SERVICE) as? KeyguardManager

            val initialNow = System.currentTimeMillis()
            initializeForegroundState(usageStatsManager, initialNow)

            var wasBreakActive = breakEndTime > System.currentTimeMillis()

            while (isRunning) {
                val currentLoopTime = System.currentTimeMillis()

                val isBreakCurrentlyActive = breakEndTime > 0L && currentLoopTime < breakEndTime
                if (wasBreakActive && !isBreakCurrentlyActive) {
                    val expiredNaturally = breakEndTime > 0L
                    wasBreakActive = false
                    breakStartTime = 0L
                    breakEndTime = 0L
                    breakDurationMs = 0L
                    ignoreBlockingUntil = 0L
                    val prefs = getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                    prefs.edit()
                        .remove("breakStartTime")
                        .remove("breakEndTime")
                        .remove("breakDurationMs")
                        .apply()
                    if (expiredNaturally) {
                        updateForegroundNotification(isBreak = false)
                        sendBreakEndedNotification()
                        syncWidgetsFromService(isFocusing = true)
                        LockoutQuickSettingsTile.requestTileUpdate(this)
                    }
                } else if (!wasBreakActive && isBreakCurrentlyActive) {
                    wasBreakActive = true
                }

                if (activeEndTime == -1L && currentLoopTime - activeStartTime >= 24 * 60 * 60 * 1000L) {
                    Log.d("FocusBlocker", "Time expired! Auto-stopping service")
                    sendSessionEndNotification()

                    val netSeconds = if (activeStartTime > 0L) {
                        ((currentLoopTime - activeStartTime - totalBreakMs) / 1000L).coerceIn(0L, 24 * 60 * 60L)
                    } else {
                        0L
                    }
                    val hasValidDuration = netSeconds in 1L..(24 * 60 * 60L)
                    if (!hasValidDuration) {
                        Log.e(
                            "FocusBlocker",
                            "Skipping completed session with invalid start time: start=$activeStartTime"
                        )
                    }
                    val prefs = getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                    val editor = prefs.edit()
                    if (hasValidDuration) {
                        editor.putLong("completed_duration", netSeconds)
                            .putLong("completed_endTime", currentLoopTime)
                            .putBoolean("completed_isStrict", isStrictActive)
                            .putLong("completed_startTime", activeStartTime)
                            .putLong("completed_targetDurationMs", sessionTargetDurationMs)
                    }
                    clearActiveSessionKeys(editor).apply()

                    isServiceActive = false
                    LockoutNotificationListener.clearSessionState();
                    widgetSessionFinishedSynced = true
                    tileSessionFinishedSynced = true
                    syncWidgetsFromService(
                        isFocusing = false,
                        completedMinutesToAdd = if (hasValidDuration) (netSeconds / 60L).toInt() else 0
                    )
                    LockoutQuickSettingsTile.requestTileUpdate(this)
                    stopSelf()
                    break
                } else if (activeEndTime > 0 && currentLoopTime >= activeEndTime) {
                    Log.d("FocusBlocker", "Timer expired! Auto-stopping service")
                    sendSessionEndNotification()

                    val durationSeconds = if (activeStartTime > 0L) {
                        ((activeEndTime - activeStartTime - totalBreakMs) / 1000L).coerceAtLeast(0L)
                    } else {
                        0L
                    }
                    val hasValidDuration = durationSeconds in 1L..(24 * 60 * 60L)
                    if (!hasValidDuration) {
                        Log.e(
                            "FocusBlocker",
                            "Skipping completed session with invalid start time: start=$activeStartTime"
                        )
                    }

                    val prefs = getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
                    val editor = prefs.edit()
                    if (hasValidDuration) {
                        editor.putLong("completed_duration", durationSeconds)
                            .putLong("completed_endTime", activeEndTime)
                            .putBoolean("completed_isStrict", isStrictActive)
                            .putLong("completed_startTime", activeStartTime)
                            .putLong("completed_targetDurationMs", sessionTargetDurationMs)
                    }
                    clearActiveSessionKeys(editor).apply()

                    isServiceActive = false
                    LockoutNotificationListener.clearSessionState()
                    widgetSessionFinishedSynced = true
                    tileSessionFinishedSynced = true
                    syncWidgetsFromService(
                        isFocusing = false,
                        completedMinutesToAdd = if (hasValidDuration) (durationSeconds / 60L).toInt() else 0
                    )
                    LockoutQuickSettingsTile.requestTileUpdate(this)
                    stopSelf()
                    break
                }

                val isScreenAwake = powerManager?.isInteractive != false
                if (isScreenAwake && currentLoopTime - lastWidgetSyncTime >= 15_000L) {
                    lastWidgetSyncTime = currentLoopTime
                    syncWidgetsFromService(isFocusing = true)
                }
                if (isScreenAwake && activeEndTime > currentLoopTime && breakEndTime <= currentLoopTime) {
                    val remainingTileMinutes =
                        ((activeEndTime - currentLoopTime + 59_999L) / 60_000L).coerceAtLeast(1L)
                    if (remainingTileMinutes != lastTileRemainingMinutes) {
                        lastTileRemainingMinutes = remainingTileMinutes
                        LockoutQuickSettingsTile.requestTileUpdate(this)
                    }
                }

                if (powerManager?.isInteractive == false || keyguardManager?.isKeyguardLocked == true) {
                    clearLauncherGuard()
                    hideBlockOverlay()
                    Thread.sleep(300)
                    continue
                }

                val nowTime = System.currentTimeMillis()
                applyLatestUsageEvents(usageStatsManager, nowTime)

                val previousForeground = currentForegroundPackage
                val decision = evaluateForegroundState(System.currentTimeMillis())
                if (decision.topPackage != null && decision.topPackage != previousForeground) {
                    Log.d("FocusBlocker", "[Native] App moved to foreground: ${decision.topPackage}")
                }

                if (decision.distractingPackage != null) {
                    Log.d("FocusBlocker", "[Native] BLOCKING ${decision.distractingPackage}!")
                    showBlockOverlay(decision.distractingPackage)
                } else if (!decision.deferHide) {
                    hideBlockOverlay()
                }

                Thread.sleep(200)
            }
        }.start()
    }

    private fun showBlockOverlay(blockedPackage: String) {
        val appLabel = appLabelCache.getOrPut(blockedPackage) {
            try {
                val appInfo = packageManager.getApplicationInfo(blockedPackage, 0)
                packageManager.getApplicationLabel(appInfo).toString()
            } catch (e: Exception) {
                "This app"
            }
        }

        val timeMessage = if (activeEndTime > 0) {
            val diffMs = activeEndTime - System.currentTimeMillis()
            val minutesLeft = (diffMs / 1000 / 60).coerceAtLeast(1)
            if (minutesLeft > 1) "$minutesLeft minutes remaining" else "Less than a minute remaining"
        } else {
            "Session in progress"
        }

        val newTitle = "$appLabel is guarded"
        val newSubtitle = "$timeMessage · Stay in the zone"

        if (isOverlayShowing && lastTitleText == newTitle && lastSubtitleText == newSubtitle) {
            return
        }

        Handler(Looper.getMainLooper()).post {
            if (isOverlayShowing) {
                if (lastTitleText != newTitle) {
                    titleView?.text = newTitle
                    lastTitleText = newTitle
                }
                if (lastSubtitleText != newSubtitle) {
                    subtitleView?.text = newSubtitle
                    lastSubtitleText = newSubtitle
                }
                return@post
            }

            lastTitleText = newTitle
            lastSubtitleText = newSubtitle

            windowManager = getSystemService(WINDOW_SERVICE) as WindowManager

            val windowLayoutParams = WindowManager.LayoutParams(
                WindowManager.LayoutParams.MATCH_PARENT,
                WindowManager.LayoutParams.MATCH_PARENT,
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O)
                    WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                else
                    WindowManager.LayoutParams.TYPE_PHONE,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                        WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
                        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
                PixelFormat.TRANSLUCENT
            ).apply {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
                }
                windowAnimations = android.R.style.Animation_Toast
            }

            val density = resources.displayMetrics.density
            fun dp(v: Int): Int = (v * density).toInt()
            fun dpF(v: Float): Float = v * density

            val isDynamicColorSupported = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S

            val dynamicBg = if (isDynamicColorSupported) {
                try {
                    getColor(android.R.color.system_neutral1_900)
                } catch (e: Exception) {
                    Color.parseColor("#161517")
                }
            } else {
                Color.parseColor("#161517")
            }

            val dynamicSurface = if (isDynamicColorSupported) {
                try {
                    getColor(android.R.color.system_neutral1_800)
                } catch (e: Exception) {
                    Color.parseColor("#1F1E20")
                }
            } else {
                Color.parseColor("#1F1E20")
            }

            val dynamicBorder = if (isDynamicColorSupported) {
                try {
                    getColor(android.R.color.system_neutral2_700)
                } catch (e: Exception) {
                    Color.parseColor("#333033")
                }
            } else {
                Color.parseColor("#333033")
            }

            val dynamicAccent = if (isDynamicColorSupported) {
                try {
                    getColor(android.R.color.system_accent1_200)
                } catch (e: Exception) {
                    Color.parseColor("#3B82F6")
                }
            } else {
                Color.parseColor("#3B82F6")
            }

            val dynamicAccentText = if (isDynamicColorSupported) {
                val r = Color.red(dynamicAccent) / 255.0
                val g = Color.green(dynamicAccent) / 255.0
                val b = Color.blue(dynamicAccent) / 255.0
                val luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
                if (luminance > 0.5) Color.parseColor("#1C1618") else Color.WHITE
            } else {
                Color.WHITE
            }

            val container = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setBackgroundColor(dynamicBg)
                gravity = Gravity.CENTER
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.MATCH_PARENT
                )
            }

            val topSpacer = Space(this).apply {
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
            }
            container.addView(topSpacer)

            val icon = TextView(this).apply {
                text = "🔒"
                textSize = 72f
                gravity = Gravity.CENTER
                setPadding(0, 0, 0, dp(16))
            }
            container.addView(icon)

            val title = TextView(this).apply {
                text = "$appLabel is guarded"
                setTextColor(Color.parseColor("#F0EDEC"))
                textSize = 26f
                setTypeface(null, Typeface.BOLD)
                gravity = Gravity.CENTER
            }
            titleView = title
            container.addView(title)

            val subtitle = TextView(this).apply {
                text = "$timeMessage · Stay in the zone"
                setTextColor(Color.parseColor("#A09896"))
                textSize = 15f
                setTypeface(null, Typeface.NORMAL)
                gravity = Gravity.CENTER
                setPadding(dp(32), dp(8), dp(32), 0)
            }
            subtitleView = subtitle
            container.addView(subtitle)

            if (!isStrictActive) {
                val breakSection = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                    gravity = Gravity.CENTER
                    val params = LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT,
                        LinearLayout.LayoutParams.WRAP_CONTENT
                    ).apply {
                        setMargins(dp(24), dp(18), dp(24), dp(4))
                    }
                    layoutParams = params
                }

                if (breaksRemaining > 0) {
                    val remainingMs = if (endTime > 0) endTime - System.currentTimeMillis() else -1L
                    val remainingMinutes = if (remainingMs > 0) (remainingMs + 30000) / 60000 else 999L

                    if (endTime == -1L || remainingMinutes >= 5) {
                        var isOptionsExpanded = false

                        val toggleButton = TextView(this).apply {
                            text = "Need a break? ($breaksRemaining left)"
                            setTextColor(Color.parseColor("#D4C7C3"))
                            textSize = 14f
                            setTypeface(null, Typeface.BOLD)
                            gravity = Gravity.CENTER
                            val bg = android.graphics.drawable.GradientDrawable().apply {
                                shape = android.graphics.drawable.GradientDrawable.RECTANGLE
                                cornerRadius = dpF(20f)
                                setColor(dynamicSurface)
                                setStroke(dp(1), dynamicBorder)
                            }
                            background = bg
                            setPadding(dp(20), dp(10), dp(20), dp(10))
                        }

                        val pillsLayout = LinearLayout(this).apply {
                            orientation = LinearLayout.HORIZONTAL
                            gravity = Gravity.CENTER
                            visibility = View.GONE
                            val pParams = LinearLayout.LayoutParams(
                                LinearLayout.LayoutParams.WRAP_CONTENT,
                                LinearLayout.LayoutParams.WRAP_CONTENT
                            ).apply {
                                topMargin = dp(12)
                            }
                            layoutParams = pParams
                        }

                        val durations = listOf(5, 10, 20, 30)
                        for (mins in durations) {
                            val isPillEnabled = endTime == -1L || remainingMinutes >= mins

                            val pill = TextView(this).apply {
                                text = "${mins}m"
                                textSize = 13f
                                setTypeface(null, Typeface.BOLD)
                                gravity = Gravity.CENTER
                                val pBg = android.graphics.drawable.GradientDrawable().apply {
                                    shape = android.graphics.drawable.GradientDrawable.RECTANGLE
                                    cornerRadius = dpF(16f)
                                    if (isPillEnabled) {
                                        setColor(dynamicSurface)
                                        setStroke(dp(1), dynamicBorder)
                                    } else {
                                        setColor(dynamicBg)
                                        setStroke(dp(1), dynamicBorder)
                                    }
                                }
                                background = pBg
                                setTextColor(
                                    if (isPillEnabled) Color.parseColor("#F0EDEC")
                                    else Color.parseColor("#5A5255")
                                )
                                setPadding(dp(14), dp(8), dp(14), dp(8))

                                val pillMargin = LinearLayout.LayoutParams(
                                    LinearLayout.LayoutParams.WRAP_CONTENT,
                                    LinearLayout.LayoutParams.WRAP_CONTENT
                                ).apply {
                                    setMargins(dp(4), 0, dp(4), 0)
                                }
                                layoutParams = pillMargin

                                if (isPillEnabled) {
                                    setOnClickListener {
                                        triggerBreak(mins)
                                    }
                                }
                            }
                            pillsLayout.addView(pill)
                        }

                        toggleButton.setOnClickListener {
                            isOptionsExpanded = !isOptionsExpanded
                            pillsLayout.visibility = if (isOptionsExpanded) View.VISIBLE else View.GONE
                        }

                        breakSection.addView(toggleButton)
                        breakSection.addView(pillsLayout)
                    } else {
                        val endingSoonText = TextView(this).apply {
                            text = "Session ending soon · Breaks unavailable"
                            setTextColor(Color.parseColor("#6E6568"))
                            textSize = 12f
                            gravity = Gravity.CENTER
                        }
                        breakSection.addView(endingSoonText)
                    }
                } else {
                    val noBreaksText = TextView(this).apply {
                        text = "No breaks left for this session"
                        setTextColor(Color.parseColor("#6E6568"))
                        textSize = 12f
                        gravity = Gravity.CENTER
                    }
                    breakSection.addView(noBreaksText)
                }

                container.addView(breakSection)
            }

            val bottomSpacer = Space(this).apply {
                layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f)
            }
            container.addView(bottomSpacer)

            val homeButton = Button(this).apply {
                text = "RETURN TO HOME"
                setTextColor(dynamicAccentText)
                textSize = 15f
                setTypeface(null, Typeface.BOLD)
                isAllCaps = true
                stateListAnimator = null

                val shape = android.graphics.drawable.GradientDrawable().apply {
                    shape = android.graphics.drawable.GradientDrawable.RECTANGLE
                    cornerRadius = dpF(24f)
                    setColor(dynamicAccent)
                }
                background = shape

                val btnParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(52)).apply {
                    setMargins(dp(32), 0, dp(32), dp(12))
                }
                layoutParams = btnParams

                setOnClickListener {
                    ignoreBlockingUntil = System.currentTimeMillis() + 2500L
                    resetForegroundTracking()
                    hideBlockOverlay()

                    val intent = Intent(Intent.ACTION_MAIN).apply {
                        addCategory(Intent.CATEGORY_HOME)
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK
                    }

                    val pendingIntent = android.app.PendingIntent.getActivity(
                        this@FocusService,
                        100,
                        intent,
                        android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE
                    )

                    try {
                        pendingIntent.send()
                    } catch (e: android.app.PendingIntent.CanceledException) {
                        startActivity(intent)
                    }
                }
            }
            container.addView(homeButton)

            val openAppButton = Button(this).apply {
                text = "OPEN LOCKOUT"
                setTextColor(Color.parseColor("#A09896"))
                textSize = 13f
                setTypeface(null, Typeface.BOLD)
                isAllCaps = true
                stateListAnimator = null

                val shape = android.graphics.drawable.GradientDrawable().apply {
                    shape = android.graphics.drawable.GradientDrawable.RECTANGLE
                    cornerRadius = dpF(24f)
                    setColor(dynamicSurface)
                    setStroke((1.5f * density).toInt().coerceAtLeast(1), dynamicBorder)
                }
                background = shape

                val btnParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(48)).apply {
                    setMargins(dp(32), 0, dp(32), dp(32))
                }
                layoutParams = btnParams

                setOnClickListener {
                    ignoreBlockingUntil = System.currentTimeMillis() + 2500L
                    resetForegroundTracking(packageName)
                    hideBlockOverlay()

                    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)?.apply {
                        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
                    }
                    if (launchIntent != null) {
                        val pendingIntent = android.app.PendingIntent.getActivity(
                            this@FocusService,
                            101,
                            launchIntent,
                            android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE
                        )

                        try {
                            pendingIntent.send()
                        } catch (e: android.app.PendingIntent.CanceledException) {
                            startActivity(launchIntent)
                        }
                    }
                }
            }
            container.addView(openAppButton)

            val scrollView = ScrollView(this).apply {
                isFillViewport = true
                overScrollMode = View.OVER_SCROLL_NEVER
                setBackgroundColor(dynamicBg)
            }
            scrollView.addView(container)

            try {
                windowManager?.addView(scrollView, windowLayoutParams)
                overlayView = scrollView
                isOverlayShowing = true
                logBlockedAttempt(blockedPackage)
            } catch (e: Exception) {
                Log.e("FocusBlocker", "Failed to add overlay", e)
            }
        }
    }

    private var titleView: TextView? = null
    private var subtitleView: TextView? = null

    private fun logBlockedAttempt(packageName: String) {
        dbExecutor.execute {
            try {
                val dbFile = java.io.File(java.io.File(filesDir, "SQLite"), "focus.db")
                if (dbFile.exists()) {
                    val db = android.database.sqlite.SQLiteDatabase.openDatabase(
                        dbFile.path,
                        null,
                        android.database.sqlite.SQLiteDatabase.OPEN_READWRITE
                    )
                    val timestamp = System.currentTimeMillis()
                    val values = android.content.ContentValues().apply {
                        put("package_name", packageName)
                        put("timestamp", timestamp)
                    }
                    db.insert("blocked_attempts", null, values)
                    db.close()
                }
            } catch (e: Exception) {
                Log.e("FocusBlocker", "Failed to log blocked attempt", e)
            }
        }
    }

    private fun triggerBreak(minutes: Int) {
        if (isStrictActive || breaksRemaining <= 0) return
        val breakMs = minutes * 60 * 1000L
        val now = System.currentTimeMillis()
        // Guard: don't grant a break that would extend past the session end
        if (endTime != -1L && (endTime - now) < breakMs) return
        breaksRemaining = (breaksRemaining - 1).coerceAtLeast(0)
        breakStartTime = now
        breakEndTime = now + breakMs
        breakDurationMs = breakMs
        ignoreBlockingUntil = breakEndTime
        totalBreakMs += breakMs
        if (endTime > 0) {
            endTime += breakMs
            activeEndTime += breakMs
        }

        val prefs = getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
        prefs.edit()
            .putLong("breakStartTime", breakStartTime)
            .putLong("breakEndTime", breakEndTime)
            .putLong("breakDurationMs", breakDurationMs)
            .putInt("breaksRemaining", breaksRemaining)
            .putLong("totalBreakMs", totalBreakMs)
            .putLong("activeEndTime", activeEndTime)
            .apply()

        updateForegroundNotification(isBreak = true, breakMinutes = minutes)

        hideBlockOverlay()
        syncWidgetsFromService(isFocusing = true)
        LockoutQuickSettingsTile.requestTileUpdate(this)
    }

    private fun hideBlockOverlay() {
        if (!isOverlayShowing) return
        Handler(Looper.getMainLooper()).post {
            if (!isOverlayShowing) return@post
            try {
                windowManager?.removeView(overlayView)
                overlayView = null
                titleView = null
                subtitleView = null
                lastTitleText = ""
                lastSubtitleText = ""
                isOverlayShowing = false
            } catch (e: Exception) {
                Log.e("FocusBlocker", "Failed to remove overlay", e)
            }
        }
    }

    internal fun syncWidgetsFromService(isFocusing: Boolean, completedMinutesToAdd: Int = 0) {
        LockoutWidgetUpdater.syncFromService(
            context = this,
            isFocusing = isFocusing,
            activeStartTime = activeStartTime,
            activeEndTime = activeEndTime,
            breakStartTime = breakStartTime,
            breakEndTime = breakEndTime,
            breakDurationMs = breakDurationMs,
            totalBreakMs = totalBreakMs,
            completedMinutesToAdd = completedMinutesToAdd
        )
    }

    override fun onDestroy() {
        if (!widgetSessionFinishedSynced) {
            widgetSessionFinishedSynced = true
            syncWidgetsFromService(isFocusing = false)
        }
        isRunning = false
        isServiceActive = false
        activeStartTime = -1L
        activeEndTime = -1L
        isStrictActive = false
        breakStartTime = 0L
        breakEndTime = 0L
        breakDurationMs = 0L
        breaksRemaining = 1
        totalBreakMs = 0L
        ignoreBlockingUntil = 0L
        sessionOrigin = "app"
        sessionTargetDurationMs = -1L
        resetForegroundTracking()
        lastTileRemainingMinutes = -1L
        if (!tileSessionFinishedSynced) {
            tileSessionFinishedSynced = true
            LockoutQuickSettingsTile.requestTileUpdate(this)
        }
        hideBlockOverlay()
        LockoutNotificationListener.clearSessionState()
        instance = null

        val manager = getSystemService(NotificationManager::class.java)
        manager?.cancel(3)

        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? {
        return null
    }

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val serviceChannel = NotificationChannel(
                CHANNEL_ID,
                "Lockout Service Channel",
                NotificationManager.IMPORTANCE_DEFAULT
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(serviceChannel)
        }
    }

    private fun sendSessionEndNotification() {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        val pendingIntent = android.app.PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE
        )

        val manager = getSystemService(NotificationManager::class.java)
        val notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
                .setContentTitle("Focus Session Complete")
                .setContentText("Great job! Your focus session has ended.")
                .setSmallIcon(android.R.drawable.ic_secure)
                .setColor(Color.parseColor("#D4C7C3"))
                .setContentIntent(pendingIntent)
                .setAutoCancel(true)
                .build()
        } else {
            Notification.Builder(this)
                .setContentTitle("Focus Session Complete")
                .setContentText("Great job! Your focus session has ended.")
                .setSmallIcon(android.R.drawable.ic_secure)
                .setColor(Color.parseColor("#D4C7C3"))
                .setContentIntent(pendingIntent)
                .setAutoCancel(true)
                .build()
        }
        manager?.notify(2, notification)
    }

    fun buildForegroundNotification(isBreak: Boolean, breakMinutes: Int = 0): Notification {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        val pendingIntent = android.app.PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE
        )

        val remoteViews = RemoteViews(packageName, R.layout.custom_notification)
        val title = if (isBreak) "Session Paused" else "Session Active"
        val desc = if (isBreak) {
            if (breakMinutes > 0) "Taking a ${breakMinutes}m break · Guarded apps unlocked"
            else "Taking a break · Guarded apps unlocked"
        } else {
            "Monitoring apps..."
        }

        remoteViews.setTextViewText(R.id.notification_title, title)
        remoteViews.setTextViewText(R.id.notification_description, desc)

        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val builder = Notification.Builder(this, CHANNEL_ID)
                .setContentTitle(title)
                .setContentText(desc)
                .setSmallIcon(android.R.drawable.ic_secure)
                .setColor(Color.parseColor("#D4C7C3"))
                .setCustomContentView(remoteViews)
                .setStyle(Notification.DecoratedCustomViewStyle())
                .setContentIntent(pendingIntent)
                .setOngoing(true)

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
            }

            builder.build()
        } else {
            Notification.Builder(this)
                .setContentTitle(title)
                .setContentText(desc)
                .setSmallIcon(android.R.drawable.ic_secure)
                .setColor(Color.parseColor("#D4C7C3"))
                .setCustomContentView(remoteViews)
                .setStyle(Notification.DecoratedCustomViewStyle())
                .setContentIntent(pendingIntent)
                .setOngoing(true)
                .build()
        }
    }

    fun updateForegroundNotification(isBreak: Boolean, breakMinutes: Int = 0) {
        val notification = buildForegroundNotification(isBreak, breakMinutes)
        val manager = getSystemService(NotificationManager::class.java)
        manager?.notify(1, notification)
    }

    fun sendBreakStartedNotification(minutes: Int) {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        val pendingIntent = android.app.PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE
        )
        val manager = getSystemService(NotificationManager::class.java)
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            Notification.Builder(this)
        }
        val notification = builder
            .setContentTitle("Session Paused")
            .setContentText("Taking a ${minutes}m break. Guarded apps are temporarily unlocked.")
            .setSmallIcon(android.R.drawable.ic_secure)
            .setColor(Color.parseColor("#D4C7C3"))
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()
        manager?.notify(3, notification)
    }

    fun sendBreakEndedNotification() {
        val launchIntent = packageManager.getLaunchIntentForPackage(packageName)
        val pendingIntent = android.app.PendingIntent.getActivity(
            this,
            0,
            launchIntent,
            android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE
        )
        val manager = getSystemService(NotificationManager::class.java)
        val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, CHANNEL_ID)
        } else {
            Notification.Builder(this)
        }
        val notification = builder
            .setContentTitle("Session Active")
            .setContentText("Your break has ended. Focus session is active again.")
            .setSmallIcon(android.R.drawable.ic_secure)
            .setColor(Color.parseColor("#D4C7C3"))
            .setContentIntent(pendingIntent)
            .setAutoCancel(true)
            .build()
        manager?.notify(3, notification)
    }
}

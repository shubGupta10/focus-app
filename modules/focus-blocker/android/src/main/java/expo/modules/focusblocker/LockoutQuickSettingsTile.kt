package expo.modules.focusblocker

import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService
import android.util.Log
import java.lang.ref.WeakReference

class LockoutQuickSettingsTile : TileService() {

    private val liveRefreshRunnable = object : Runnable {
        override fun run() {
            if (!isListening || listeningInstance?.get() !== this@LockoutQuickSettingsTile) return
            syncTileState()
            scheduleLiveRefreshIfNeeded()
        }
    }

    override fun onTileAdded() {
        super.onTileAdded()
        syncTileState()
    }

    override fun onStartListening() {
        super.onStartListening()
        listeningInstance = WeakReference(this)
        isListening = true
        syncTileState()
        scheduleLiveRefreshIfNeeded()
    }

    override fun onStopListening() {
        super.onStopListening()
        mainHandler.removeCallbacks(liveRefreshRunnable)
        if (listeningInstance?.get() === this) {
            isListening = false
            listeningInstance = null
        }
    }

    override fun onDestroy() {
        mainHandler.removeCallbacks(liveRefreshRunnable)
        if (listeningInstance?.get() === this) {
            isListening = false
            listeningInstance = null
        }
        super.onDestroy()
    }

    override fun onClick() {
        super.onClick()
        if (isLocked) {
            unlockAndRun { performClick() }
        } else {
            performClick()
        }
    }

    private fun performClick() {
        if (FocusService.isServiceActive) {
            val now = System.currentTimeMillis()
            val isTimedExpired = FocusService.activeEndTime > 0L && FocusService.activeEndTime <= now
            if (isTimedExpired) {
                launchApp("lockout://?activeSession=1")
            } else {
                openBreakModal()
            }
            return
        }

        val result = FocusSessionLauncher.startFromTile(this)
        when (result) {
            TileLaunchResult.Started -> {
                val durationMinutes = FocusSessionLauncher.resolveDurationMinutes(this)
                val activeSubtitle = if (durationMinutes == -1) "Focusing" else "${durationMinutes}m left"
                applyTileState(isActive = true, subtitleText = activeSubtitle)
            }

            TileLaunchResult.Restoring -> {
                Log.d(TAG, "Restoring active session from tile")
            }

            TileLaunchResult.AlreadyActive -> {
                openBreakModal()
            }

            TileLaunchResult.MissingApps,
            TileLaunchResult.MissingPermissions,
            TileLaunchResult.FallbackOpenApp -> {
                Log.d(TAG, "Opening app from tile click due to ${result::class.simpleName}")
                launchApp("lockout://?startTimer=1")
            }
        }
    }

    private fun openBreakModal() {
        val breakIntent = Intent(this, TileBreakActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        }
        launchTileActivity(breakIntent, requestCode = 4021)
    }

    private fun syncTileState() {
        val now = System.currentTimeMillis()
        val serviceActive = FocusService.isServiceActive
        val isTimedExpired = serviceActive && FocusService.activeEndTime > 0L && FocusService.activeEndTime <= now
        val isEffectivelyActive = serviceActive && !isTimedExpired

        if (isEffectivelyActive) {
            val subtitleText = when {
                FocusService.breakEndTime > now -> "On break"
                FocusService.activeEndTime <= 0L -> "Focusing"
                else -> {
                    val remainingMinutes =
                        ((FocusService.activeEndTime - now + 59_999L) / 60_000L).coerceAtLeast(1L)
                    "${remainingMinutes}m left"
                }
            }
            applyTileState(isActive = true, subtitleText = subtitleText)
        } else {
            val idleMinutes = FocusSessionLauncher.resolveDurationMinutes(this)
            val isStrict = FocusSessionLauncher.isStrictEnabled(this)
            val subtitleText = when {
                idleMinutes == -1 -> "Stopwatch"
                isStrict -> "${idleMinutes}m · Strict"
                else -> "${idleMinutes}m"
            }
            applyTileState(isActive = false, subtitleText = subtitleText)
        }
    }

    private fun scheduleLiveRefreshIfNeeded() {
        mainHandler.removeCallbacks(liveRefreshRunnable)
        if (!isListening || !FocusService.isServiceActive) return

        val now = System.currentTimeMillis()
        val nextEventAt = when {
            FocusService.breakEndTime > now -> FocusService.breakEndTime
            FocusService.activeEndTime > now -> FocusService.activeEndTime
            else -> -1L
        }
        val delayMs = if (nextEventAt > now) {
            minOf(10_000L, (nextEventAt - now + 150L).coerceAtLeast(500L))
        } else {
            10_000L
        }
        mainHandler.postDelayed(liveRefreshRunnable, delayMs)
    }

    private fun applyTileState(isActive: Boolean, subtitleText: String) {
        val tile = qsTile ?: return
        tile.state = if (isActive) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
        tile.label = "Lockout"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            tile.subtitle = subtitleText
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            tile.contentDescription = "Lockout, $subtitleText"
        }
        tile.updateTile()
    }

    private fun launchApp(deepLink: String) {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(deepLink)).apply {
            setPackage(packageName)
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_CLEAR_TOP or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
        }
        launchTileActivity(intent, requestCode = deepLink.hashCode())
    }

    private fun launchTileActivity(intent: Intent, requestCode: Int) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                val pendingIntent = PendingIntent.getActivity(
                    this,
                    requestCode,
                    intent,
                    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
                )
                startActivityAndCollapse(pendingIntent)
            } else {
                @Suppress("DEPRECATION")
                startActivityAndCollapse(intent)
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to launch activity from tile", e)
        }
    }

    companion object {
        private const val TAG = "LockoutQuickSettingsTile"
        private val mainHandler = Handler(Looper.getMainLooper())

        @Volatile
        private var isListening: Boolean = false

        @Volatile
        private var listeningInstance: WeakReference<LockoutQuickSettingsTile>? = null

        private fun requestSystemListeningState(appContext: Context) {
            try {
                requestListeningState(
                    appContext,
                    ComponentName(appContext, LockoutQuickSettingsTile::class.java)
                )
            } catch (e: Exception) {
                Log.w(TAG, "Failed to request tile update", e)
            }
        }

        fun requestTileUpdate(context: Context) {
            val appContext = context.applicationContext
            if (isListening && listeningInstance?.get() != null) {
                mainHandler.post {
                    val current = listeningInstance?.get()
                    if (isListening && current != null) {
                        current.syncTileState()
                        current.scheduleLiveRefreshIfNeeded()
                    } else {
                        requestSystemListeningState(appContext)
                    }
                }
            } else {
                requestSystemListeningState(appContext)
            }
        }
    }
}
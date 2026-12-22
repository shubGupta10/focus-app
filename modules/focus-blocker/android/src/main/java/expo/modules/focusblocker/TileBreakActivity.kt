package expo.modules.focusblocker

import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.graphics.ColorUtils

class TileBreakActivity : BaseTileDialogActivity() {

    private companion object {
        val BREAK_PRESETS = listOf(5, 10, 20, 30)
    }

    private data class BreakChipRefs(
        val minutes: Int,
        val container: FrameLayout,
        val labelView: TextView,
        val baseContentDescription: String
    )

    private val tickerHandler = Handler(Looper.getMainLooper())
    private val breakChips = mutableListOf<BreakChipRefs>()

    private lateinit var liveStatusView: TextView
    private var breakUnavailableHint: TextView? = null
    private var startBreakButton: TextView? = null

    private var startedOnBreak: Boolean = false
    private var selectedBreakMinutes: Int = 5
    private var currentAvailableBreaks: List<Int> = emptyList()

    private val tickerRunnable = object : Runnable {
        override fun run() {
            if (!refreshLiveStatusOrClose()) return
            tickerHandler.postDelayed(this, 1000L)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val now = System.currentTimeMillis()
        val isTimedExpired =
            FocusService.activeEndTime > 0L && FocusService.activeEndTime <= now
        if (!FocusService.isServiceActive || isTimedExpired) {
            finishDialogSafely()
            return
        }

        startedOnBreak = FocusService.breakEndTime > now
        val availableBreaks = if (startedOnBreak) emptyList() else FocusService.getAvailableBreaks()

        currentAvailableBreaks = availableBreaks
        selectedBreakMinutes = availableBreaks.firstOrNull() ?: 5

        setupDialogShell(
            closeContentDescription = "Close session controls",
            reservedVerticalDp = 200
        ) { card, scroll ->
            card.addView(
                buildTitleView(
                    titleText = if (startedOnBreak) "On a Break" else "Focus Active",
                    bottomMarginDp = 8
                )
            )

            liveStatusView = TextView(this).apply {
                setTextColor(palette.textSecondaryColor)
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
                typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
                fontFeatureSettings = "tnum"
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply {
                    bottomMargin = if (startedOnBreak) dp(12) else dp(22)
                }
            }
            card.addView(liveStatusView)

            if (!startedOnBreak) {
                val optionsContent = LinearLayout(this).apply {
                    orientation = LinearLayout.VERTICAL
                }

                val sectionLabel = TextView(this).apply {
                    text = "Take a break"
                    setTextColor(palette.textColor)
                    setTextSize(TypedValue.COMPLEX_UNIT_SP, 14f)
                    typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
                    layoutParams = LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT,
                        LinearLayout.LayoutParams.WRAP_CONTENT
                    ).apply {
                        bottomMargin = dp(12)
                    }
                }
                optionsContent.addView(sectionLabel)
                optionsContent.addView(buildBreakChipsRow())

                breakUnavailableHint = TextView(this).apply {
                    setTextColor(palette.textSecondaryColor)
                    setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
                    typeface = Typeface.create("sans-serif", Typeface.NORMAL)
                    visibility = View.GONE
                    layoutParams = LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT,
                        LinearLayout.LayoutParams.WRAP_CONTENT
                    ).apply {
                        topMargin = dp(12)
                    }
                }.also { optionsContent.addView(it) }

                scroll.addView(optionsContent)
                card.addView(scroll)
            }

            card.addView(buildActionsRow())

            if (!startedOnBreak) {
                updateBreakChipUI()
            }
            refreshLiveStatusOrClose()
            tickerHandler.postDelayed(tickerRunnable, 1000L)
        }
    }

    private fun buildBreakChipsRow(): LinearLayout {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }

        BREAK_PRESETS.forEachIndexed { idx, minutes ->
            val chip = FrameLayout(this).apply {
                minimumHeight = dp(52)
                setPadding(dp(4), dp(11), dp(4), dp(11))
                isClickable = true
                isFocusable = true
                layoutParams = LinearLayout.LayoutParams(
                    0,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    1f
                ).apply {
                    if (idx < BREAK_PRESETS.lastIndex) {
                        marginEnd = dp(10)
                    }
                }
                setOnClickListener { view ->
                    if (minutes !in currentAvailableBreaks) return@setOnClickListener
                    if (selectedBreakMinutes == minutes) return@setOnClickListener
                    performTickHaptic(view)
                    selectedBreakMinutes = minutes
                    updateBreakChipUI()
                }
            }

            val label = TextView(this).apply {
                text = formatDurationChipText(minutes)
                gravity = Gravity.CENTER
                setTextSize(TypedValue.COMPLEX_UNIT_SP, 16f)
                fontFeatureSettings = "tnum"
                layoutParams = FrameLayout.LayoutParams(
                    FrameLayout.LayoutParams.MATCH_PARENT,
                    FrameLayout.LayoutParams.WRAP_CONTENT,
                    Gravity.CENTER
                )
            }

            chip.addView(label)
            row.addView(chip)
            breakChips.add(
                BreakChipRefs(
                    minutes = minutes,
                    container = chip,
                    labelView = label,
                    baseContentDescription = "$minutes minute break"
                )
            )
        }

        return row
    }

    private fun buildActionsRow(): LinearLayout {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.END or Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                topMargin = dp(24)
            }
        }

        val dismissButton = buildTextActionButton(
            label = if (startedOnBreak) "Close" else "Cancel",
            textColor = if (startedOnBreak) palette.accentColor else palette.textSecondaryColor,
            contentDesc = if (startedOnBreak) "Close" else "Cancel"
        ) {
            animateOutAndFinish()
        }.apply {
            if (!startedOnBreak) {
                (layoutParams as? LinearLayout.LayoutParams)?.marginEnd = dp(10)
            }
        }

        row.addView(dismissButton)

        if (startedOnBreak) {
            /* End break is not exposed in the main app UI yet; keep hidden until shipped in-app.
            val endBreakButton = buildFilledActionButton(
                label = "End break",
                contentDesc = "End break and resume focus"
            ) { view ->
                performConfirmHaptic(view)
                FocusService.endBreak(this)
                animateOutAndFinish()
            }
            row.addView(endBreakButton)
            */
        } else {
            val primaryButton = buildFilledActionButton(
                label = "Start ${selectedBreakMinutes}m break",
                contentDesc = "Start $selectedBreakMinutes minute break"
            ) { view ->
                if (selectedBreakMinutes !in currentAvailableBreaks) return@buildFilledActionButton
                performConfirmHaptic(view)
                FocusService.startBreak(this, selectedBreakMinutes.toDouble())
                animateOutAndFinish()
            }.also { startBreakButton = it }
            row.addView(primaryButton)
        }

        return row
    }

    private fun updateBreakChipUI() {
        val unselectedStroke = if (palette.isDark) 0 else dp(1)
        val unselectedBorderColor = ColorUtils.setAlphaComponent(palette.borderColor, 95)

        for (chip in breakChips) {
            val isEnabled = chip.minutes in currentAvailableBreaks
            val isSelected = isEnabled && selectedBreakMinutes == chip.minutes

            chip.container.isEnabled = isEnabled
            chip.container.isClickable = isEnabled
            chip.container.isFocusable = isEnabled
            chip.container.alpha = if (isEnabled) 1f else 0.38f

            if (!isEnabled) {
                chip.container.background = GradientDrawable().apply {
                    setColor(palette.cardBgColor)
                    if (unselectedStroke > 0) {
                        setStroke(unselectedStroke, unselectedBorderColor)
                    }
                    cornerRadius = dp(14).toFloat()
                }
                chip.labelView.setTextColor(palette.textSecondaryColor)
                chip.labelView.typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
                chip.container.isSelected = false
                chip.container.contentDescription = "${chip.baseContentDescription}, unavailable"
                chip.container.accessibilityDelegate = object : View.AccessibilityDelegate() {
                    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
                        super.onInitializeAccessibilityNodeInfo(host, info)
                        info.isCheckable = false
                        info.isChecked = false
                        info.isEnabled = false
                    }
                }
            } else {
                chip.container.background = makeSelectablePill(
                    fillColor = if (isSelected) palette.accentColor else palette.cardBgColor,
                    strokeColor = if (isSelected) palette.accentColor else unselectedBorderColor,
                    strokeWidthPx = if (isSelected) 0 else unselectedStroke,
                    radiusPx = dp(14).toFloat()
                )
                chip.labelView.setTextColor(
                    if (isSelected) palette.accentForegroundColor else palette.textColor
                )
                chip.labelView.typeface = if (isSelected) {
                    Typeface.DEFAULT_BOLD
                } else {
                    Typeface.create("sans-serif-medium", Typeface.NORMAL)
                }
                applyOptionAccessibility(chip.container, chip.baseContentDescription, isSelected)
            }
        }

        val hasBreaks = currentAvailableBreaks.isNotEmpty()
        startBreakButton?.apply {
            isEnabled = hasBreaks
            isClickable = hasBreaks
            isFocusable = hasBreaks
            alpha = if (hasBreaks) 1f else 0.42f
            if (hasBreaks) {
                text = "Start ${selectedBreakMinutes}m break"
                contentDescription = "Start $selectedBreakMinutes minute break"
                setTextColor(palette.accentForegroundColor)
                background = makeSelectablePill(
                    fillColor = palette.accentColor,
                    strokeColor = palette.accentColor,
                    strokeWidthPx = 0,
                    radiusPx = dp(22).toFloat()
                )
            } else {
                text = "Start break"
                contentDescription = "Start break, unavailable"
                setTextColor(palette.textSecondaryColor)
                background = GradientDrawable().apply {
                    setColor(palette.cardBgColor)
                    if (unselectedStroke > 0) {
                        setStroke(unselectedStroke, unselectedBorderColor)
                    }
                    cornerRadius = dp(22).toFloat()
                }
            }
        }

        breakUnavailableHint?.apply {
            val hint = resolveBreakUnavailableHint()
            if (hint != null) {
                text = hint
                visibility = View.VISIBLE
            } else {
                visibility = View.GONE
            }
        }
    }

    private fun resolveBreakUnavailableHint(): String? {
        if (currentAvailableBreaks.isNotEmpty()) return null
        if (FocusService.isStrictActive) {
            return "Breaks unavailable in Strict mode"
        }
        if (FocusService.breaksRemaining <= 0) {
            return "No breaks left for this session"
        }
        val activeStart = FocusService.activeStartTime
        val activeEnd = FocusService.activeEndTime
        if (activeEnd > 0L && activeStart > 0L) {
            val totalSessionMinutes =
                ((activeEnd - activeStart - FocusService.totalBreakMs) + 30000L) / 60000L
            if (totalSessionMinutes < 15L) {
                return "Breaks require a 15m or longer session"
            }
        }
        return "Session ending soon · Breaks unavailable"
    }

    private fun refreshLiveStatusOrClose(): Boolean {
        val now = System.currentTimeMillis()
        if (!FocusService.isServiceActive) {
            animateOutAndFinish()
            return false
        }
        val activeEnd = FocusService.activeEndTime
        if (activeEnd > 0L && activeEnd <= now) {
            animateOutAndFinish()
            return false
        }

        if (startedOnBreak) {
            val breakEnd = FocusService.breakEndTime
            if (breakEnd <= now) {
                animateOutAndFinish()
                return false
            }
            liveStatusView.text = "${formatDurationText(breakEnd - now)} left · Apps unlocked"
        } else {
            if (FocusService.breakEndTime > now) {
                animateOutAndFinish()
                return false
            }
            val liveAvailable = FocusService.getAvailableBreaks()
            if (liveAvailable != currentAvailableBreaks) {
                currentAvailableBreaks = liveAvailable
                if (liveAvailable.isNotEmpty() && selectedBreakMinutes !in liveAvailable) {
                    selectedBreakMinutes =
                        liveAvailable.lastOrNull { it <= selectedBreakMinutes } ?: liveAvailable.first()
                }
                updateBreakChipUI()
            }
            val strictPrefix = if (FocusService.isStrictActive) "Strict · " else ""
            liveStatusView.text = if (activeEnd <= 0L) {
                val start = FocusService.activeStartTime
                val elapsed = if (start > 0L) {
                    (now - start - FocusService.totalBreakMs).coerceAtLeast(0L)
                } else {
                    0L
                }
                "${strictPrefix}Stopwatch · ${formatDurationText(elapsed)}"
            } else {
                "${strictPrefix}${formatDurationText(activeEnd - now)} remaining"
            }
        }
        return true
    }

    private fun formatDurationText(ms: Long): String {
        val totalSeconds = (ms / 1000L).coerceAtLeast(0L)
        val hours = totalSeconds / 3600L
        val minutes = (totalSeconds % 3600L) / 60L
        val seconds = totalSeconds % 60L
        return when {
            hours > 0L -> "${hours}h ${minutes}m"
            minutes > 0L -> String.format("%dm %02ds", minutes, seconds)
            else -> "${seconds}s"
        }
    }

    override fun onDestroy() {
        tickerHandler.removeCallbacks(tickerRunnable)
        super.onDestroy()
    }
}

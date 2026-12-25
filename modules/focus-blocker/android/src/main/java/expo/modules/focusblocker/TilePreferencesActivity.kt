package expo.modules.focusblocker

import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.graphics.ColorUtils

class TilePreferencesActivity : BaseTileDialogActivity() {

    private data class ChipRefs(
        val preset: Int,
        val container: FrameLayout,
        val labelView: TextView,
        val leadingIcon: ImageView?,
        val trailingCheck: ImageView?,
        val baseContentDescription: String
    )

    private val optionChips = mutableListOf<ChipRefs>()

    private lateinit var strictRow: LinearLayout
    private lateinit var strictIcon: ImageView
    private lateinit var strictSubtitle: TextView
    private lateinit var strictSwitchTrack: FrameLayout
    private lateinit var strictSwitchThumb: View

    private var selectedPreset: Int = 25
    private var strictEnabled: Boolean = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val prefs = getSharedPreferences("FocusBlockerState", Context.MODE_PRIVATE)
        val savedDefault = prefs.getInt("defaultTimerMinutes", 25)
        val defaultMinutes = if (savedDefault == -1 || savedDefault > 0) savedDefault else 25

        val timedPresets = listOf(5, 15, 25, 30, 45, 60, 90, 120)
        val validPresets = timedPresets.toSet() + (-1)
        val savedPreset = prefs.getInt("tileDurationMinutes", 0)
        val initialResolved = if (savedPreset == 0) defaultMinutes else savedPreset
        selectedPreset = if (initialResolved in validPresets) initialResolved else 25
        strictEnabled = prefs.getBoolean("tileStrictMode", false)

        setupDialogShell(
            closeContentDescription = "Close duration dialog",
            reservedVerticalDp = 220
        ) { card, scroll ->
            card.addView(
                buildTitleView(
                    titleText = "Quick Tile Duration",
                    bottomMarginDp = if (FocusService.isServiceActive) 12 else 22
                )
            )

            if (FocusService.isServiceActive) {
                card.addView(buildActiveNoteBanner())
            }

            val optionsContent = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
            }
            optionsContent.addView(buildChipRow(listOf(5, 15, 25, 30), bottomMarginDp = 10))
            optionsContent.addView(buildChipRow(listOf(45, 60, 90, 120), bottomMarginDp = 14))
            optionsContent.addView(buildStopwatchPill())
            optionsContent.addView(buildStrictModeRow())

            scroll.addView(optionsContent)
            card.addView(scroll)

            card.addView(buildActionsRow { actionView ->
                performConfirmHaptic(actionView)
                val strictToSave = if (selectedPreset == -1) false else strictEnabled
                prefs.edit()
                    .putInt("tileDurationMinutes", selectedPreset)
                    .putBoolean("tileStrictMode", strictToSave)
                    .apply()
                LockoutQuickSettingsTile.requestTileUpdate(this)
                animateOutAndFinish()
            })

            updateSelectionUI()
            updateStrictRowUI(animated = false)
        }
    }

    private fun buildActiveNoteBanner(): LinearLayout {
        val banner = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(14), dp(10), dp(14), dp(10))
            background = GradientDrawable().apply {
                setColor(palette.cardBgColor)
                cornerRadius = dp(12).toFloat()
            }
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                bottomMargin = dp(16)
            }
        }

        val infoIcon = ImageView(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(15), dp(15)).apply {
                marginEnd = dp(8)
            }
            setImageResource(R.drawable.ic_tile_info)
            imageTintList = ColorStateList.valueOf(palette.accentColor)
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }

        val text = TextView(this).apply {
            text = "Applies to your next session"
            setTextColor(palette.textSecondaryColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        }

        banner.addView(infoIcon)
        banner.addView(text)
        return banner
    }

    private fun buildChipRow(presets: List<Int>, bottomMarginDp: Int): LinearLayout {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                bottomMargin = dp(bottomMarginDp)
            }
        }

        presets.forEachIndexed { idx, minutes ->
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
                    if (idx < presets.lastIndex) {
                        marginEnd = dp(10)
                    }
                }
                setOnClickListener { view -> selectPreset(minutes, view) }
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
            optionChips.add(
                ChipRefs(
                    preset = minutes,
                    container = chip,
                    labelView = label,
                    leadingIcon = null,
                    trailingCheck = null,
                    baseContentDescription = "$minutes minutes"
                )
            )
        }
        return row
    }

    private fun buildStopwatchPill(): FrameLayout {
        val pill = FrameLayout(this).apply {
            minimumHeight = dp(52)
            setPadding(dp(16), dp(11), dp(16), dp(11))
            isClickable = true
            isFocusable = true
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                bottomMargin = dp(12)
            }
            setOnClickListener { view -> selectPreset(-1, view) }
        }

        val centerContent = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            )
        }

        val timerIcon = ImageView(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(18), dp(18)).apply {
                marginEnd = dp(8)
            }
            setImageResource(R.drawable.ic_tile_stopwatch)
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }

        val label = TextView(this).apply {
            text = "Stopwatch"
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 15f)
        }

        centerContent.addView(timerIcon)
        centerContent.addView(label)

        val trailingCheck = ImageView(this).apply {
            layoutParams = FrameLayout.LayoutParams(dp(18), dp(18), Gravity.END or Gravity.CENTER_VERTICAL)
            setImageResource(R.drawable.ic_tile_check)
            imageTintList = ColorStateList.valueOf(palette.accentForegroundColor)
            visibility = View.GONE
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }

        pill.addView(centerContent)
        pill.addView(trailingCheck)

        optionChips.add(
            ChipRefs(
                preset = -1,
                container = pill,
                labelView = label,
                leadingIcon = timerIcon,
                trailingCheck = trailingCheck,
                baseContentDescription = "Stopwatch, no time limit"
            )
        )
        return pill
    }

    private fun buildStrictModeRow(): LinearLayout {
        val subtleBorder = ColorUtils.setAlphaComponent(palette.borderColor, 95)
        strictRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(58)
            setPadding(dp(16), dp(12), dp(16), dp(12))
            isClickable = true
            isFocusable = true
            background = makeSelectablePill(
                fillColor = palette.cardBgColor,
                strokeColor = subtleBorder,
                strokeWidthPx = if (palette.isDark) 0 else dp(1),
                radiusPx = dp(16).toFloat()
            )
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            setOnClickListener { view ->
                if (selectedPreset == -1) return@setOnClickListener
                performTickHaptic(view)
                strictEnabled = !strictEnabled
                updateStrictRowUI(animated = true)
            }
        }

        strictIcon = ImageView(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(18), dp(18)).apply {
                marginEnd = dp(12)
            }
            setImageResource(R.drawable.ic_tile_shield)
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
        }

        val textColumn = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                0,
                LinearLayout.LayoutParams.WRAP_CONTENT,
                1f
            ).apply {
                marginEnd = dp(12)
            }
        }

        val titleView = TextView(this).apply {
            text = "Strict mode"
            setTextColor(palette.textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        }

        strictSubtitle = TextView(this).apply {
            setTextColor(palette.textSecondaryColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f)
            setPadding(0, dp(2), 0, 0)
        }

        textColumn.addView(titleView)
        textColumn.addView(strictSubtitle)

        strictSwitchTrack = FrameLayout(this).apply {
            layoutParams = LinearLayout.LayoutParams(dp(44), dp(26))
            importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS
        }

        strictSwitchThumb = View(this).apply {
            layoutParams = FrameLayout.LayoutParams(dp(20), dp(20), Gravity.START or Gravity.CENTER_VERTICAL).apply {
                marginStart = dp(3)
            }
        }
        strictSwitchTrack.addView(strictSwitchThumb)

        strictRow.addView(strictIcon)
        strictRow.addView(textColumn)
        strictRow.addView(strictSwitchTrack)
        return strictRow
    }

    private fun buildActionsRow(onSave: (View) -> Unit): LinearLayout {
        val actions = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.END or Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                topMargin = dp(24)
            }
        }

        val cancelButton = buildTextActionButton(
            label = "Cancel",
            textColor = palette.textSecondaryColor,
            contentDesc = "Cancel"
        ) {
            animateOutAndFinish()
        }.apply {
            (layoutParams as? LinearLayout.LayoutParams)?.marginEnd = dp(10)
        }

        val saveButton = buildFilledActionButton(
            label = "Save",
            contentDesc = "Save tile duration",
            onClick = onSave
        )

        actions.addView(cancelButton)
        actions.addView(saveButton)
        return actions
    }

    private fun selectPreset(preset: Int, view: View) {
        if (selectedPreset == preset) return
        performTickHaptic(view)
        selectedPreset = preset
        updateSelectionUI()
        updateStrictRowUI(animated = true)
    }

    private fun updateSelectionUI() {
        val unselectedStroke = if (palette.isDark) 0 else dp(1)
        val unselectedBorderColor = ColorUtils.setAlphaComponent(palette.borderColor, 95)

        for (chip in optionChips) {
            val isSelected = selectedPreset == chip.preset
            val cornerRadius = if (chip.preset == -1) dp(16).toFloat() else dp(14).toFloat()

            chip.container.background = makeSelectablePill(
                fillColor = if (isSelected) palette.accentColor else palette.cardBgColor,
                strokeColor = if (isSelected) palette.accentColor else unselectedBorderColor,
                strokeWidthPx = if (isSelected) 0 else unselectedStroke,
                radiusPx = cornerRadius
            )
            chip.labelView.setTextColor(
                if (isSelected) palette.accentForegroundColor else palette.textColor
            )
            chip.labelView.typeface = if (isSelected) {
                Typeface.DEFAULT_BOLD
            } else {
                Typeface.create("sans-serif-medium", Typeface.NORMAL)
            }
            chip.leadingIcon?.imageTintList = ColorStateList.valueOf(
                if (isSelected) palette.accentForegroundColor else palette.textSecondaryColor
            )
            chip.trailingCheck?.visibility = if (isSelected) View.VISIBLE else View.GONE
            applyOptionAccessibility(chip.container, chip.baseContentDescription, isSelected)
        }
    }

    private fun updateStrictRowUI(animated: Boolean) {
        val isTimed = selectedPreset != -1
        val effectiveOn = isTimed && strictEnabled

        strictRow.isEnabled = isTimed
        strictRow.alpha = if (isTimed) 1f else 0.45f
        strictSubtitle.text = if (isTimed) {
            "1.5x coins · No early cancel"
        } else {
            "Requires timed session"
        }
        strictIcon.imageTintList = ColorStateList.valueOf(
            if (effectiveOn) palette.accentColor else palette.textSecondaryColor
        )

        strictSwitchTrack.background = GradientDrawable().apply {
            setColor(
                if (effectiveOn) palette.accentColor
                else ColorUtils.setAlphaComponent(palette.borderColor, 160)
            )
            cornerRadius = dp(13).toFloat()
        }
        strictSwitchThumb.background = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(
                if (effectiveOn) palette.accentForegroundColor
                else palette.sheetBgColor
            )
        }

        val targetX = if (effectiveOn) dp(18).toFloat() else 0f
        if (animated) {
            strictSwitchThumb.animate().translationX(targetX).setDuration(140L).start()
        } else {
            strictSwitchThumb.translationX = targetX
        }

        strictRow.contentDescription = if (!isTimed) {
            "Strict mode, requires timed session, disabled"
        } else if (effectiveOn) {
            "Strict mode, 1.5x coins, no early cancel, on"
        } else {
            "Strict mode, 1.5x coins, no early cancel, off"
        }
        strictRow.accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
                super.onInitializeAccessibilityNodeInfo(host, info)
                info.isCheckable = true
                info.isChecked = effectiveOn
            }
        }
    }

    override fun onDestroy() {
        if (::strictSwitchThumb.isInitialized) {
            strictSwitchThumb.animate().cancel()
        }
        super.onDestroy()
    }
}

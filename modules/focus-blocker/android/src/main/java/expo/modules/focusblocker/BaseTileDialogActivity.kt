package expo.modules.focusblocker

import android.animation.ValueAnimator
import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.net.Uri
import android.os.Build
import android.text.SpannableString
import android.text.Spanned
import android.text.style.RelativeSizeSpan
import android.util.TypedValue
import android.view.Gravity
import android.view.HapticFeedbackConstants
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.view.accessibility.AccessibilityNodeInfo
import android.view.animation.AccelerateInterpolator
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.window.OnBackInvokedCallback
import android.window.OnBackInvokedDispatcher
import androidx.core.graphics.ColorUtils
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

abstract class BaseTileDialogActivity : Activity() {

    protected class BoundedScrollView(context: Context) : ScrollView(context) {
        var maxHeightPx: Int = 0

        override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
            val constrainedSpec = if (maxHeightPx > 0) {
                MeasureSpec.makeMeasureSpec(
                    minOf(MeasureSpec.getSize(heightMeasureSpec), maxHeightPx),
                    MeasureSpec.AT_MOST
                )
            } else {
                heightMeasureSpec
            }
            super.onMeasure(widthMeasureSpec, constrainedSpec)
        }
    }

    internal lateinit var palette: TileSheetPalette
    private lateinit var scrimView: View
    protected lateinit var dialogCard: LinearLayout
    protected lateinit var optionsScrollView: BoundedScrollView

    private var isClosing: Boolean = false
    private var backCallback: OnBackInvokedCallback? = null

    protected fun setupDialogShell(
        closeContentDescription: String,
        reservedVerticalDp: Int = 196,
        populateCard: (LinearLayout, BoundedScrollView) -> Unit
    ) {
        palette = LockoutWidgetUpdater.resolveTileSheetPalette(this)
        configureEdgeToEdgeWindow()

        val root = FrameLayout(this).apply {
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        scrimView = View(this).apply {
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
            setBackgroundColor(palette.scrimColor)
            alpha = 0f
            contentDescription = closeContentDescription
            setOnClickListener { animateOutAndFinish() }
        }
        root.addView(scrimView)

        val subtleOutline = ColorUtils.setAlphaComponent(palette.borderColor, if (palette.isDark) 96 else 120)
        dialogCard = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            isClickable = true
            elevation = dp(12).toFloat()
            setPadding(dp(24), dp(26), dp(24), dp(22))
            background = GradientDrawable().apply {
                setColor(palette.sheetBgColor)
                setStroke(dp(1), subtleOutline)
                cornerRadius = dp(28).toFloat()
            }
            layoutParams = FrameLayout.LayoutParams(
                computeDialogWidth(0),
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER
            )
        }

        optionsScrollView = BoundedScrollView(this).apply {
            isVerticalScrollBarEnabled = false
            overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }

        populateCard(dialogCard, optionsScrollView)

        root.addView(dialogCard)
        setContentView(root)

        ViewCompat.setOnApplyWindowInsetsListener(root) { _, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val horizontalInsets = insets.left + insets.right
            val verticalInsets = insets.top + insets.bottom

            (dialogCard.layoutParams as? FrameLayout.LayoutParams)?.let { lp ->
                lp.width = computeDialogWidth(horizontalInsets)
                lp.leftMargin = insets.left + dp(20)
                lp.rightMargin = insets.right + dp(20)
                lp.topMargin = insets.top + dp(16)
                lp.bottomMargin = insets.bottom + dp(16)
                dialogCard.layoutParams = lp
            }

            optionsScrollView.maxHeightPx = maxOf(
                dp(120),
                resources.displayMetrics.heightPixels - verticalInsets - dp(reservedVerticalDp)
            )
            windowInsets
        }
        ViewCompat.requestApplyInsets(root)

        registerBackHandler()
        playEntranceAnimation()
    }

    private fun playEntranceAnimation() {
        dialogCard.visibility = View.INVISIBLE
        dialogCard.post {
            if (isFinishing || isDestroyed) return@post
            if (areAnimationsEnabled()) {
                dialogCard.alpha = 0f
                dialogCard.scaleX = 0.94f
                dialogCard.scaleY = 0.94f
                dialogCard.visibility = View.VISIBLE

                scrimView.animate()
                    .alpha(1f)
                    .setDuration(150L)
                    .start()

                dialogCard.animate()
                    .alpha(1f)
                    .scaleX(1f)
                    .scaleY(1f)
                    .setDuration(180L)
                    .setInterpolator(DecelerateInterpolator(1.6f))
                    .start()
            } else {
                scrimView.alpha = 1f
                dialogCard.alpha = 1f
                dialogCard.scaleX = 1f
                dialogCard.scaleY = 1f
                dialogCard.visibility = View.VISIBLE
            }
        }
    }

    private fun computeDialogWidth(horizontalInsetsPx: Int): Int {
        val available = (resources.displayMetrics.widthPixels - horizontalInsetsPx - dp(40))
            .coerceAtLeast(dp(200))
        return minOf(available, dp(360))
    }

    private fun configureEdgeToEdgeWindow() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
        window.setDimAmount(0f)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            val params = window.attributes
            params.layoutInDisplayCutoutMode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
            } else {
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
            }
            window.attributes = params
        }
        @Suppress("DEPRECATION")
        window.statusBarColor = Color.TRANSPARENT
        @Suppress("DEPRECATION")
        window.navigationBarColor = Color.TRANSPARENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.isStatusBarContrastEnforced = false
            window.isNavigationBarContrastEnforced = false
        }
    }

    protected fun buildTitleView(titleText: String, bottomMarginDp: Int): TextView {
        return TextView(this).apply {
            text = titleText
            setTextColor(palette.textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 21f)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            letterSpacing = -0.015f
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                bottomMargin = dp(bottomMarginDp)
            }
        }
    }

    protected fun formatDurationChipText(minutes: Int): CharSequence {
        val numberPart = minutes.toString()
        val full = "${numberPart}m"
        return SpannableString(full).apply {
            setSpan(
                RelativeSizeSpan(0.75f),
                numberPart.length,
                full.length,
                Spanned.SPAN_EXCLUSIVE_EXCLUSIVE
            )
        }
    }

    protected fun buildTextActionButton(
        label: String,
        textColor: Int,
        contentDesc: String,
        onClick: (View) -> Unit
    ): TextView {
        return TextView(this).apply {
            text = label
            gravity = Gravity.CENTER
            minimumHeight = dp(44)
            setPadding(dp(14), dp(10), dp(14), dp(10))
            setTextColor(textColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            background = makeSelectablePill(
                fillColor = Color.TRANSPARENT,
                strokeColor = Color.TRANSPARENT,
                strokeWidthPx = 0,
                radiusPx = dp(22).toFloat()
            )
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            contentDescription = contentDesc
            setOnClickListener(onClick)
        }
    }

    protected fun buildFilledActionButton(
        label: String,
        contentDesc: String,
        onClick: (View) -> Unit
    ): TextView {
        return TextView(this).apply {
            text = label
            gravity = Gravity.CENTER
            minimumHeight = dp(44)
            minimumWidth = dp(80)
            setPadding(dp(20), dp(10), dp(20), dp(10))
            setTextColor(palette.accentForegroundColor)
            setTextSize(TypedValue.COMPLEX_UNIT_SP, 14.5f)
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            background = makeSelectablePill(
                fillColor = palette.accentColor,
                strokeColor = palette.accentColor,
                strokeWidthPx = 0,
                radiusPx = dp(22).toFloat()
            )
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            contentDescription = contentDesc
            setOnClickListener(onClick)
        }
    }

    protected fun makeSelectablePill(
        fillColor: Int,
        strokeColor: Int,
        strokeWidthPx: Int,
        radiusPx: Float
    ): RippleDrawable {
        val content = GradientDrawable().apply {
            setColor(fillColor)
            if (strokeWidthPx > 0) {
                setStroke(strokeWidthPx, strokeColor)
            }
            cornerRadius = radiusPx
        }
        val mask = GradientDrawable().apply {
            setColor(Color.WHITE)
            cornerRadius = radiusPx
        }
        val rippleColor = ColorUtils.setAlphaComponent(
            if (palette.isDark) Color.WHITE else Color.BLACK,
            36
        )
        return RippleDrawable(ColorStateList.valueOf(rippleColor), content, mask)
    }

    protected fun applyOptionAccessibility(
        view: View,
        baseDescription: String,
        isSelected: Boolean
    ) {
        view.isSelected = isSelected
        view.contentDescription = if (isSelected) "$baseDescription, selected" else baseDescription
        view.accessibilityDelegate = object : View.AccessibilityDelegate() {
            override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
                super.onInitializeAccessibilityNodeInfo(host, info)
                info.isCheckable = true
                info.isChecked = isSelected
            }
        }
    }

    protected fun openLockoutActiveSession() {
        val intent = Intent(Intent.ACTION_VIEW, Uri.parse("lockout://?activeSession=1")).apply {
            setPackage(packageName)
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                        Intent.FLAG_ACTIVITY_CLEAR_TOP or
                        Intent.FLAG_ACTIVITY_SINGLE_TOP
            )
        }
        startActivity(intent)
        finishDialogSafely()
    }

    protected fun performTickHaptic(view: View) {
        view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
    }

    protected fun performConfirmHaptic(view: View) {
        view.performHapticFeedback(
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                HapticFeedbackConstants.CONFIRM
            } else {
                HapticFeedbackConstants.VIRTUAL_KEY
            }
        )
    }

    private fun registerBackHandler() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val callback = OnBackInvokedCallback { animateOutAndFinish() }
            backCallback = callback
            onBackInvokedDispatcher.registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                callback
            )
        }
    }

    @Suppress("DEPRECATION")
    override fun onBackPressed() {
        animateOutAndFinish()
    }

    protected fun animateOutAndFinish() {
        if (isClosing) return
        isClosing = true

        if (areAnimationsEnabled()) {
            scrimView.animate()
                .alpha(0f)
                .setDuration(120L)
                .start()
            dialogCard.animate()
                .alpha(0f)
                .scaleX(0.95f)
                .scaleY(0.95f)
                .setDuration(120L)
                .setInterpolator(AccelerateInterpolator(1.2f))
                .withEndAction { finishDialogSafely() }
                .start()
        } else {
            finishDialogSafely()
        }
    }

    protected fun finishDialogSafely() {
        if (!isFinishing && !isDestroyed) {
            finishAndRemoveTask()
        }
    }

    private fun areAnimationsEnabled(): Boolean {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.O || ValueAnimator.areAnimatorsEnabled()
    }

    protected fun dp(value: Int): Int {
        return TypedValue.applyDimension(
            TypedValue.COMPLEX_UNIT_DIP,
            value.toFloat(),
            resources.displayMetrics
        ).toInt()
    }

    override fun onDestroy() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            backCallback?.let { onBackInvokedDispatcher.unregisterOnBackInvokedCallback(it) }
            backCallback = null
        }
        if (::scrimView.isInitialized) {
            scrimView.animate().cancel()
        }
        if (::dialogCard.isInitialized) {
            dialogCard.animate().cancel()
        }
        super.onDestroy()
    }
}

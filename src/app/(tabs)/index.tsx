import { ActionPill } from "@/components/ActionPill";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { CoinIcon } from "@/components/CoinIcon";
import { PermissionModal } from "@/components/modals/PermissionModal";
import { useTheme } from "@/contexts/ThemeContext";
import { ActiveSessionUI } from "@/features/session/components/ActiveSessionUI";
import { CentralFocusOrb } from "@/features/session/components/CentralFocusOrb";
import { EndSessionModal } from "@/features/session/components/modals/EndSessionModal";
import { SessionResultModal } from "@/features/session/components/modals/SessionResultModal";
import TimerSelectionModal from "@/features/session/components/modals/TimerSelectionModal";
import { useSettings } from "@/hooks/useSettings";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";

import { useCallback, useEffect, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSessionController } from "../../features/session/hooks/useSessionController";
import { secondsToHoursAndMinutes } from "../../utils/timeUtils";
import { useAutoUpdateCheck } from "@/hooks/useAutoUpdateCheck";
import { useDynamicReducedMotion } from "@/hooks/useDynamicReducedMotion";
import { useNotification } from "@/hooks/useNotifications";
import { useAppStore } from "@/store/useAppStore";
import { WhatsNewModal } from "@/components/modals/WhatsNewModal";
import { formatCoinBalance } from "@/features/stats/utils/stats_utils";
import { useFeedbackTrigger } from "@/hooks/useFeedbackTrigger";
import { FeedbackMilestoneModal } from "@/features/feedback/components/FeedbackMilestoneModal";
import { useObserve } from "expo-observe";
import { useTranslation } from "react-i18next";
import FocusBlocker from "../../../modules/focus-blocker/src/FocusBlockerModule";

export default function Index() {
    const { t } = useTranslation();
    const { width, height } = useWindowDimensions();
    const isSmallDevice = width < 380 || height < 740;
    const { getSetting } = useSettings();
    const { activeStyle, colors } = useTheme();
    const [isCheckingOnboarding, setIsCheckingOnboarding] = useState(true);
    const { unreadCount } = useNotification();
    const reducedMotion = useDynamicReducedMotion();
    const { whatsNew, dismissWhatsNew } = useAutoUpdateCheck();
    const totalCoins = useAppStore((state) => state.stats.total_coins);
    const defaultDurationMinutes = useAppStore((state) => state.defaultDurationMinutes);
    const {
        isPromptVisible: isFeedbackPromptVisible,
        completedSessionCount,
        checkMilestone: checkFeedbackMilestone,
        dismissPrompt: dismissFeedbackPrompt,
    } = useFeedbackTrigger();
    const { markInteractive } = useObserve();

    const { startTimer, activeSession } = useLocalSearchParams<{
        startTimer?: string;
        activeSession?: string;
    }>();
    const {
        engine,
        hasAllPermissions,
        hasSelectedApps,
        showPermission,
        isTimerModalVisible,
        setIsTimerModalVisible,
        isEndModalVisible,
        setIsEndModalVisible,
        sessionResult,
        setSessionResult,
        handleCompleteSession,
        confirmEndSession,
        handleFocusPress,
        handleClosePermissionModal,
        handleWidgetStartPress,
        skipsRemaining,
        resetCountdownText,
        todayStats,
        checkPermissions
    } = useSessionController();

    const { loadSelectedApps, checkPermissions: checkEnginePermissions, refreshSessionState } = engine;

    useEffect(() => {
        if (startTimer !== "1" || isCheckingOnboarding) return;
        let cancelled = false;
        handleWidgetStartPress().then((handled) => {
            if (!cancelled && handled) {
                router.setParams({ startTimer: undefined });
            }
        });
        return () => {
            cancelled = true;
        };
    }, [startTimer, isCheckingOnboarding, engine.selectedApps.length, handleWidgetStartPress]);

    useEffect(() => {
        if (activeSession !== "1" || isCheckingOnboarding) return;
        router.setParams({ activeSession: undefined });
        checkPermissions();
        void refreshSessionState().then(() => handleCompleteSession());
    }, [activeSession, isCheckingOnboarding, checkPermissions, refreshSessionState, handleCompleteSession]);

    useEffect(() => {
        getSetting("haptics_enabled").then((val) => {
            if (val !== null) useAppStore.getState().setHapticsEnabled(val === "true");
        });
        getSetting("streak_reminder_enabled").then((val) => {
            FocusBlocker.setStreakReminderEnabled?.(val !== "false", 20, 0);
        });
        getSetting("default_timer").then((val) => {
            if (val !== null) {
                const parsed = parseInt(val, 10);
                if (Number.isFinite(parsed) && (parsed > 0 || parsed === -1)) {
                    useAppStore.getState().setDefaultDurationMinutes(parsed);
                    FocusBlocker.setDefaultTimerMinutes?.(parsed);
                }
            }
        });

        const checkFirstRun = async () => {
            const completed = await getSetting("has_completed_onboarding");
            if (completed !== "true") {
                router.replace("/onboarding");
            } else {
                setIsCheckingOnboarding(false);
            }
        };
        checkFirstRun();
    }, [getSetting]);

    useEffect(() => {
        if (!isCheckingOnboarding) {
            markInteractive();
        }
    }, [isCheckingOnboarding, markInteractive]);

    useFocusEffect(
        useCallback(() => {
            const frameId = requestAnimationFrame(() => {
                loadSelectedApps();
                checkEnginePermissions();
                refreshSessionState();
            });
            return () => cancelAnimationFrame(frameId);
        }, [loadSelectedApps, checkEnginePermissions, refreshSessionState])
    );

    const { hours: todayHours, minutes: todayMinutes } = secondsToHoursAndMinutes(todayStats.today_focus_seconds);
    const todayTimeString =
        todayStats.today_focus_seconds === 0
            ? t("common.time.hoursShort", { hours: 0 })
            : todayHours > 0
                ? t("common.time.hoursMinutesShort", { hours: todayHours, minutes: todayMinutes })
                : t("common.time.minutesShort", { minutes: todayMinutes });

    if (isCheckingOnboarding) {
        return <SafeAreaView className="flex-1 bg-background" style={activeStyle} />;
    }

    const hour = new Date().getHours();
    const greeting =
        hour < 12
            ? t("home.greetings.morning")
            : hour < 18
                ? t("home.greetings.afternoon")
                : t("home.greetings.evening");

    const presetPillLabel =
        defaultDurationMinutes === -1
            ? t("home.presetPill.stopwatch", { defaultValue: "Quick start Stopwatch" })
            : t("home.presetPill.timed", {
                minutes: defaultDurationMinutes,
                defaultValue: "Quick start {{minutes}}m",
            });

    return (
        <SafeAreaView className="flex-1 bg-background" style={activeStyle} edges={['top', 'left', 'right']}>
            {!engine.isSessionActive && (
                <Animated.View
                    entering={reducedMotion ? undefined : FadeIn.duration(300)}
                    exiting={reducedMotion ? undefined : FadeOut.duration(200)}
                    className={`px-6 ${isSmallDevice ? "pt-3 pb-2" : "pt-5 pb-3"} w-full z-10`}
                >
                    <View className="flex-row justify-between items-center">
                        <Text
                            className={`flex-1 mr-3 text-text font-black tracking-tight leading-tight ${isSmallDevice ? "text-2xl" : "text-3xl"}`}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.45}
                        >
                            {(!hasSelectedApps || !hasAllPermissions)
                                ? t("home.setup.headerTitle", { defaultValue: "Quick Setup" })
                                : greeting}
                        </Text>

                        <View className={`flex-row items-center ${isSmallDevice ? "gap-1.5" : "gap-2"}`}>
                            <ActionPill
                                onPress={() => router.push("/shop")}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 4 }}
                                className={`px-3 ${isSmallDevice ? "h-9" : "h-10"}`}
                                label={formatCoinBalance(totalCoins)}
                                labelClassName="text-text font-bold text-sm ml-1.5"
                                leftIcon={<CoinIcon size={16} />}
                                showChevron
                                chevronSize={13}
                                accessibilityLabel={t("home.header.openShop", { balance: formatCoinBalance(totalCoins) })}
                                style={{ elevation: 0, shadowOpacity: 0 }}
                            />

                            <View className="flex-row items-center gap-[2px]">
                                <AnimatedPressable
                                    onPress={() => router.push("/notifications")}
                                    hapticMode="light"
                                    scaleTo={0.92}
                                    hitSlop={{ top: isSmallDevice ? 6 : 4, bottom: isSmallDevice ? 6 : 4, left: isSmallDevice ? 6 : 4, right: 1 }}
                                    className={`${isSmallDevice ? "w-9 h-9" : "w-10 h-10"} bg-surfaceElevated items-center justify-center`}
                                    style={{
                                        borderTopLeftRadius: 20,
                                        borderBottomLeftRadius: 20,
                                        borderTopRightRadius: 6,
                                        borderBottomRightRadius: 6,
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel={t("home.header.openNotifications")}
                                >
                                    <Ionicons
                                        name="notifications-outline"
                                        size={isSmallDevice ? 18 : 20}
                                        color={colors.textSecondary}
                                    />

                                    {unreadCount > 0 && (
                                        <View className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] rounded-full bg-accent items-center justify-center px-1 border-[1.5px] border-background">
                                            <Text className="text-accentForeground text-[10px] font-black leading-none">
                                                {unreadCount > 9 ? "9+" : unreadCount}
                                            </Text>
                                        </View>
                                    )}
                                </AnimatedPressable>

                                <AnimatedPressable
                                    onPress={() => router.push("/settings")}
                                    hapticMode="light"
                                    scaleTo={0.92}
                                    hitSlop={{ top: isSmallDevice ? 6 : 4, bottom: isSmallDevice ? 6 : 4, left: 1, right: isSmallDevice ? 6 : 4 }}
                                    className={`${isSmallDevice ? "w-9 h-9" : "w-10 h-10"} bg-surfaceElevated items-center justify-center`}
                                    style={{
                                        borderTopLeftRadius: 6,
                                        borderBottomLeftRadius: 6,
                                        borderTopRightRadius: 20,
                                        borderBottomRightRadius: 20,
                                    }}
                                    accessibilityRole="button"
                                    accessibilityLabel={t("home.header.openSettings")}
                                >
                                    <Ionicons
                                        name="settings-outline"
                                        size={isSmallDevice ? 18 : 20}
                                        color={colors.textSecondary}
                                    />
                                </AnimatedPressable>
                            </View>
                        </View>
                    </View>

                    <Text
                        className={`text-textSecondary ${isSmallDevice ? "text-xs" : "text-sm"} font-medium mt-0.5`}
                        numberOfLines={1}
                    >
                        {(!hasSelectedApps || !hasAllPermissions) ? (
                            t("home.setup.headerSubtitle", { defaultValue: "Complete setup to start focusing" })
                        ) : todayStats.today_focus_seconds === 0 ? (
                            t("home.stats.noFocusToday", { defaultValue: "No focus yet today" })
                        ) : (
                            <>
                                <Text className="text-accent font-bold">{todayTimeString}</Text>{" "}
                                {t("home.stats.focusedToday")}
                            </>
                        )}
                    </Text>
                </Animated.View>
            )}

            <View className="flex-1 w-full max-w-md mx-auto relative">
                {!engine.isSessionActive ? (
                    <Animated.View
                        key="idle-ui"
                        entering={reducedMotion ? undefined : FadeIn.duration(300)}
                        exiting={reducedMotion ? undefined : FadeOut.duration(200)}
                        className={`absolute inset-0 flex-1 items-center px-6 ${isSmallDevice ? "py-2" : "py-4"} w-full`}
                    >
                        {(!hasSelectedApps || !hasAllPermissions) && (
                            <View className={`items-center ${isSmallDevice ? "mt-1" : "mt-2"}`}>
                                <View
                                    className={`flex-row items-center ${isSmallDevice ? "mt-1" : "mt-3"}`}
                                >
                                    <Ionicons
                                        name={!hasSelectedApps ? "apps-outline" : "shield-outline"}
                                        size={15}
                                        color={colors.accent}
                                        style={{ marginRight: 7 }}
                                    />
                                    <Text className="text-textSecondary font-semibold text-xs">
                                        {!hasSelectedApps ? t("home.setup.chooseAppsStep") : t("home.setup.enablePermissionsStep")}
                                    </Text>
                                </View>
                            </View>
                        )}

                        <View className={`flex-1 items-center justify-center ${isSmallDevice ? "pb-2" : "pb-4"}`}>
                            <CentralFocusOrb
                                isActive={false}
                                onStartPress={handleFocusPress}
                                idleIcon={!hasSelectedApps ? "apps-outline" : !hasAllPermissions ? "shield-checkmark-outline" : "play"}
                                idleLabel={
                                    !hasSelectedApps
                                        ? t("home.orb.chooseApps", { defaultValue: "Choose Apps" })
                                        : !hasAllPermissions
                                            ? t("home.orb.allowAccess", { defaultValue: "Allow Access" })
                                            : t("home.orb.startShort", { defaultValue: "Start Focus" })
                                }
                                idleAccessibilityLabel={
                                    !hasSelectedApps
                                        ? t("home.setup.chooseAppsStep")
                                        : !hasAllPermissions
                                            ? t("home.setup.enablePermissionsStep")
                                            : undefined
                                }
                            />
                        </View>

                        <View
                            className="w-full mt-auto flex-row items-center justify-center gap-[2px]"
                            style={{ marginBottom: isSmallDevice ? 16 : 24 }}
                        >
                            {hasSelectedApps && hasAllPermissions ? (
                                <>
                                    <View style={{ flexGrow: 1, flexShrink: 1 }}>
                                        <ActionPill
                                            onPress={() => {
                                                if (!hasSelectedApps || !hasAllPermissions) {
                                                    handleFocusPress();
                                                    return;
                                                }
                                                engine.startSession(defaultDurationMinutes, false);
                                            }}
                                            animation="segment"
                                            hapticMode="medium"
                                            hitSlop={{ top: 4, bottom: 4 }}
                                            className={`w-full px-3.5 ${isSmallDevice ? "h-10" : "h-11"}`}
                                            style={{
                                                borderTopLeftRadius: 24,
                                                borderBottomLeftRadius: 24,
                                                borderTopRightRadius: 6,
                                                borderBottomRightRadius: 6,
                                            }}
                                            label={presetPillLabel}
                                            leftIcon={
                                                <Ionicons
                                                    name="flash-outline"
                                                    size={16}
                                                    color={colors.accent}
                                                    style={{ marginRight: 6 }}
                                                />
                                            }
                                            accessibilityLabel={t("home.presetPill.a11y", {
                                                label: presetPillLabel,
                                                defaultValue: "Quick start session: {{label}}",
                                            })}
                                        />
                                    </View>

                                    <View style={{ flexGrow: 1, flexShrink: 1 }}>
                                        <ActionPill
                                            onPress={() => router.push("/(tabs)/apps")}
                                            animation="segment"
                                            hitSlop={{ top: 4, bottom: 4 }}
                                            className={`w-full px-3.5 ${isSmallDevice ? "h-10" : "h-11"}`}
                                            style={{
                                                borderTopLeftRadius: 6,
                                                borderBottomLeftRadius: 6,
                                                borderTopRightRadius: 24,
                                                borderBottomRightRadius: 24,
                                            }}
                                            label={t("home.blockedPill.count", { count: engine.selectedApps.length })}
                                            leftIcon={
                                                <Ionicons
                                                    name="shield-checkmark-outline"
                                                    size={16}
                                                    color={colors.accent}
                                                    style={{ marginRight: 6 }}
                                                />
                                            }
                                            showChevron
                                        />
                                    </View>
                                </>
                            ) : (
                                <ActionPill
                                    onPress={() => router.push("/(tabs)/apps")}
                                    hitSlop={{ top: 4, bottom: 4 }}
                                    className={`self-center px-5 ${isSmallDevice ? "h-10" : "h-11"}`}
                                    label={t("home.blockedPill.count", { count: engine.selectedApps.length })}
                                    labelClassName="text-text font-semibold text-[13px]"
                                    leftIcon={
                                        <Ionicons
                                            name="shield-checkmark-outline"
                                            size={16}
                                            color={colors.accent}
                                            style={{ marginRight: 6 }}
                                        />
                                    }
                                    showChevron
                                />
                            )}
                        </View>
                    </Animated.View>
                ) : (
                    <Animated.View
                        key="active-ui"
                        entering={reducedMotion ? undefined : FadeIn.duration(400).delay(50)}
                        exiting={reducedMotion ? undefined : FadeOut.duration(200)}
                        className="absolute inset-0"
                    >
                        <ActiveSessionUI
                            onStopPress={handleFocusPress}
                            startTime={engine.sessionStartTime}
                            endTime={engine.sessionEndTime}
                            blockedAppsCount={engine.selectedApps.length}
                            isStrict={engine.isStrictSession}
                            skipsRemaining={skipsRemaining}
                        />
                    </Animated.View>
                )}
            </View>

            <TimerSelectionModal
                visible={isTimerModalVisible}
                onClose={() => setIsTimerModalVisible(false)}
                onStartSession={(durationMinutes, isStrict) => {
                    setIsTimerModalVisible(false);
                    engine.startSession(durationMinutes, isStrict);
                }}
            />

            <PermissionModal
                visible={showPermission}
                onClose={handleClosePermissionModal}
            />

            <SessionResultModal
                visible={sessionResult !== null}
                onClose={() => {
                    setSessionResult(null);
                    checkFeedbackMilestone();
                }}
                result={sessionResult}
            />

            <EndSessionModal
                visible={isEndModalVisible}
                onClose={() => setIsEndModalVisible(false)}
                onConfirmEnd={confirmEndSession}
                isStrict={engine.isStrictSession}
                resetCountdownText={resetCountdownText}
            />

            <WhatsNewModal
                visible={Boolean(whatsNew)}
                data={whatsNew}
                onClose={dismissWhatsNew}
            />

            <FeedbackMilestoneModal
                visible={isFeedbackPromptVisible}
                onClose={dismissFeedbackPrompt}
                sessionCount={completedSessionCount}
            />
        </SafeAreaView>
    );
}

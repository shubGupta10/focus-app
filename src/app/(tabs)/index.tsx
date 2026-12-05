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
    const currentStreak = useAppStore((state) => state.stats.current_streak);
    const defaultDurationMinutes = useAppStore((state) => state.defaultDurationMinutes);
    const {
        isPromptVisible: isFeedbackPromptVisible,
        completedSessionCount,
        checkMilestone: checkFeedbackMilestone,
        dismissPrompt: dismissFeedbackPrompt,
    } = useFeedbackTrigger();
    const { markInteractive } = useObserve();

    const { startTimer } = useLocalSearchParams<{ startTimer?: string }>();
    const [pendingWidgetStart, setPendingWidgetStart] = useState(false);
    const {
        engine,
        hasAllPermissions,
        hasSelectedApps,
        showPermission,
        setShowPermission,
        isTimerModalVisible,
        setIsTimerModalVisible,
        isEndModalVisible,
        setIsEndModalVisible,
        sessionResult,
        setSessionResult,
        confirmEndSession,
        handleFocusPress,
        handleClosePermissionModal,
        handleWidgetStartPress,
        skipsRemaining,
        resetCountdownText,
        todayStats
    } = useSessionController();

    useEffect(() => {
        if (startTimer === "1") {
            setPendingWidgetStart(true);
            router.setParams({ startTimer: undefined });
        }
    }, [startTimer]);

    useEffect(() => {
        if (!pendingWidgetStart || isCheckingOnboarding) return;
        let cancelled = false;
        handleWidgetStartPress().then((handled) => {
            if (!cancelled && handled) {
                setPendingWidgetStart(false);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [pendingWidgetStart, isCheckingOnboarding, engine.selectedApps.length]);

    useEffect(() => {
        getSetting("haptics_enabled").then((val) => {
            if (val !== null) useAppStore.getState().setHapticsEnabled(val === "true");
        });
        getSetting("default_timer").then((val) => {
            if (val !== null) {
                const parsed = parseInt(val, 10);
                if (Number.isFinite(parsed) && (parsed > 0 || parsed === -1)) {
                    useAppStore.getState().setDefaultDurationMinutes(parsed);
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
    }, []);

    useEffect(() => {
        if (!isCheckingOnboarding) {
            markInteractive();
        }
    }, [isCheckingOnboarding, markInteractive]);

    const { loadSelectedApps, checkPermissions: checkEnginePermissions, refreshSessionState } = engine;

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
                            className={`flex-1 mr-3 text-text font-black ${isSmallDevice ? "text-xl" : "text-2xl"} tracking-tight leading-tight`}
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.8}
                        >
                            {(!hasSelectedApps || !hasAllPermissions)
                                ? t("home.setup.headerTitle", { defaultValue: "Quick Setup" })
                                : greeting}
                        </Text>

                        <View className="flex-row items-center">
                            <AnimatedPressable
                                onPress={() => router.push("/shop")}
                                hapticMode="light"
                                scaleTo={0.94}
                                hitSlop={{ top: 6, bottom: 6, left: 6, right: 4 }}
                                android_ripple={{ color: colors.border, foreground: true }}
                                className={`flex-row items-center justify-center bg-surfaceElevated border border-border px-3 rounded-full shadow-sm ${isSmallDevice ? "h-9 mr-1" : "h-10 mr-1.5"
                                    }`}
                                style={{ elevation: 2 }}
                                accessibilityRole="button"
                                accessibilityLabel={t("home.header.openShop", { balance: formatCoinBalance(totalCoins) })}
                            >
                                <CoinIcon size={16} />
                                <Text className="text-text font-bold text-sm ml-1.5">{formatCoinBalance(totalCoins)}</Text>
                                <Ionicons name="chevron-forward" size={13} color={colors.textSecondary} style={{ marginLeft: 4, marginTop: 1 }} />
                            </AnimatedPressable>

                            <AnimatedPressable
                                onPress={() => router.push("/notifications")}
                                hapticMode="light"
                                scaleTo={0.88}
                                hitSlop={2}
                                android_ripple={{ color: colors.border, borderless: true, radius: 22 }}
                                className="w-11 h-11 rounded-full items-center justify-center"
                                accessibilityRole="button"
                                accessibilityLabel={t("home.header.openNotifications")}
                            >
                                <Ionicons name="notifications-outline" size={22} color={colors.textSecondary} />

                                {unreadCount > 0 && (
                                    <View className="absolute top-1.5 right-1.5 min-w-[17px] h-[17px] rounded-full bg-accent items-center justify-center px-1 border-[1.5px] border-background">
                                        <Text className="text-accentForeground text-[9px] font-black leading-none">
                                            {unreadCount > 9 ? "9+" : unreadCount}
                                        </Text>
                                    </View>
                                )}
                            </AnimatedPressable>

                            <AnimatedPressable
                                onPress={() => router.push("/settings")}
                                hapticMode="light"
                                scaleTo={0.88}
                                hitSlop={2}
                                android_ripple={{ color: colors.border, borderless: true, radius: 22 }}
                                className="w-11 h-11 -mr-2.5 rounded-full items-center justify-center"
                                accessibilityRole="button"
                                accessibilityLabel={t("home.header.openSettings")}
                            >
                                <Ionicons name="settings-outline" size={22} color={colors.textSecondary} />
                            </AnimatedPressable>
                        </View>
                    </View>

                    <Text
                        className={`text-textSecondary ${isSmallDevice ? "text-xs" : "text-[13px]"} font-medium mt-0.5`}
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
                                {currentStreak > 0 && (
                                    <>
                                        {" · "}
                                        <Text className="text-accent font-bold">{currentStreak}</Text>{" "}
                                        {t("home.stats.dayStreak", { defaultValue: "day streak" })}
                                    </>
                                )}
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
                                <AnimatedPressable
                                    onPress={() => {
                                        if (!hasSelectedApps) {
                                            router.push("/(tabs)/apps");
                                        } else if (!hasAllPermissions) {
                                            setShowPermission(true);
                                        }
                                    }}
                                    hapticMode="light"
                                    scaleTo={0.96}
                                    accessibilityRole="button"
                                    accessibilityLabel={!hasSelectedApps ? t("home.setup.chooseAppsStep") : t("home.setup.enablePermissionsStep")}
                                    className={`flex-row items-center bg-surfaceElevated border border-border px-5 ${isSmallDevice ? "py-2.5 mt-1" : "py-3 mt-3"} rounded-full shadow-sm`}
                                    style={{
                                        elevation: 3,
                                        shadowColor: "#000",
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.06,
                                        shadowRadius: 8,
                                    }}
                                >
                                    <Ionicons
                                        name={!hasSelectedApps ? "apps-outline" : "shield-outline"}
                                        size={18}
                                        color={colors.accent}
                                        style={{ marginRight: 8 }}
                                    />
                                    <Text className="text-text font-bold text-[15px] mr-2">
                                        {!hasSelectedApps ? t("home.setup.chooseAppsStep") : t("home.setup.enablePermissionsStep")}
                                    </Text>
                                    <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                                </AnimatedPressable>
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
                            className="w-full mt-auto flex-row items-center justify-center gap-2.5"
                            style={{ marginBottom: isSmallDevice ? 16 : 24 }}
                        >
                            {hasSelectedApps && hasAllPermissions ? (
                                <>
                                    <View style={{ flexGrow: 1, flexShrink: 1 }}>
                                        <AnimatedPressable
                                            onPress={() => {
                                                if (!hasSelectedApps || !hasAllPermissions) {
                                                    handleFocusPress();
                                                    return;
                                                }
                                                engine.startSession(defaultDurationMinutes, false);
                                            }}
                                            hapticMode="medium"
                                            scaleTo={0.96}
                                            hitSlop={{ top: 4, bottom: 4 }}
                                            android_ripple={{ color: colors.border, foreground: true }}
                                            accessibilityRole="button"
                                            accessibilityLabel={t("home.presetPill.a11y", {
                                                label: presetPillLabel,
                                                defaultValue: "Quick start session: {{label}}",
                                            })}
                                            className={`w-full bg-surfaceElevated border border-border rounded-full px-3.5 ${isSmallDevice ? "h-10" : "h-11"} flex-row items-center justify-center shadow-sm`}
                                            style={{
                                                elevation: 2,
                                                shadowColor: "#000",
                                                shadowOffset: { width: 0, height: 2 },
                                                shadowOpacity: 0.05,
                                                shadowRadius: 6,
                                            }}
                                        >
                                            <Ionicons
                                                name="flash-outline"
                                                size={16}
                                                color={colors.accent}
                                                style={{ marginRight: 6 }}
                                            />
                                            <Text
                                                className="text-text font-semibold text-[13px] shrink"
                                                numberOfLines={1}
                                            >
                                                {presetPillLabel}
                                            </Text>
                                        </AnimatedPressable>
                                    </View>

                                    <View style={{ flexGrow: 1, flexShrink: 1 }}>
                                        <AnimatedPressable
                                            onPress={() => router.push("/(tabs)/apps")}
                                            hapticMode="light"
                                            scaleTo={0.96}
                                            hitSlop={{ top: 4, bottom: 4 }}
                                            android_ripple={{ color: colors.border, foreground: true }}
                                            accessibilityRole="button"
                                            accessibilityLabel={t("home.blockedPill.count", { count: engine.selectedApps.length })}
                                            className={`w-full bg-surfaceElevated border border-border rounded-full px-3.5 ${isSmallDevice ? "h-10" : "h-11"} flex-row items-center justify-center shadow-sm`}
                                            style={{
                                                elevation: 2,
                                                shadowColor: "#000",
                                                shadowOffset: { width: 0, height: 2 },
                                                shadowOpacity: 0.05,
                                                shadowRadius: 6,
                                            }}
                                        >
                                            <Ionicons name="shield-checkmark-outline" size={16} color={colors.accent} style={{ marginRight: 6 }} />
                                            <Text
                                                className="text-text font-semibold text-[13px] shrink"
                                                numberOfLines={1}
                                            >
                                                {t("home.blockedPill.count", { count: engine.selectedApps.length })}
                                            </Text>
                                            <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} style={{ marginLeft: 4, marginTop: 1 }} />
                                        </AnimatedPressable>
                                    </View>
                                </>
                            ) : (
                                <AnimatedPressable
                                    onPress={() => router.push("/(tabs)/apps")}
                                    hapticMode="light"
                                    scaleTo={0.96}
                                    hitSlop={{ top: 4, bottom: 4 }}
                                    android_ripple={{ color: colors.border, foreground: true }}
                                    accessibilityRole="button"
                                    accessibilityLabel={t("home.blockedPill.count", { count: engine.selectedApps.length })}
                                    className={`self-center bg-surfaceElevated border border-border rounded-full px-5 ${isSmallDevice ? "h-10" : "h-11"} flex-row items-center justify-center shadow-sm`}
                                    style={{
                                        elevation: 2,
                                        shadowColor: "#000",
                                        shadowOffset: { width: 0, height: 2 },
                                        shadowOpacity: 0.05,
                                        shadowRadius: 6,
                                    }}
                                >
                                    <Ionicons name="shield-checkmark-outline" size={16} color={colors.accent} style={{ marginRight: 6 }} />
                                    <Text
                                        className="text-text font-semibold text-[13px]"
                                        numberOfLines={1}
                                    >
                                        {t("home.blockedPill.count", { count: engine.selectedApps.length })}
                                    </Text>
                                    <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} style={{ marginLeft: 4, marginTop: 1 }} />
                                </AnimatedPressable>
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

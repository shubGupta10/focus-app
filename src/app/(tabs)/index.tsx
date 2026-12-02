import { AnimatedPressable } from "@/components/AnimatedPressable";
import { PermissionModal } from "@/components/modals/PermissionModal";
import { useTheme } from "@/contexts/ThemeContext";
import { ActiveSessionUI } from "@/features/session/components/ActiveSessionUI";
import { CentralFocusOrb } from "@/features/session/components/CentralFocusOrb";
import { EndSessionModal } from "@/features/session/components/modals/EndSessionModal";
import { SessionResultModal } from "@/features/session/components/modals/SessionResultModal";
import TimerSelectionModal from "@/features/session/components/modals/TimerSelectionModal";
import { useSettings } from "@/hooks/useSettings";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, router, useFocusEffect, useLocalSearchParams } from "expo-router";

import { useCallback, useEffect, useRef, useState } from "react";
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
    const loggedRender = useRef(false);
    if (!loggedRender.current) {
        loggedRender.current = true;
        console.warn("[BOOT] 3f: Index render");
    }
    const { t } = useTranslation();
    const { width, height } = useWindowDimensions();
    const isSmallDevice = width < 380 || height < 740;
    const { getSetting } = useSettings();
    const { activeStyle, colors } = useTheme();
    const [isCheckingOnboarding, setIsCheckingOnboarding] = useState(true);
    const [needsOnboarding, setNeedsOnboarding] = useState(false);
    const { unreadCount } = useNotification();
    const reducedMotion = useDynamicReducedMotion();
    const { whatsNew, dismissWhatsNew } = useAutoUpdateCheck();
    const totalCoins = useAppStore((state) => state.stats.total_coins);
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
            try {
                const completed = await getSetting("has_completed_onboarding");
                console.warn("[BOOT] 5: Index checkFirstRun =", completed);
                if (completed !== "true") {
                    setNeedsOnboarding(true);
                }
            } finally {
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

    if (needsOnboarding) {
        return <Redirect href="/onboarding" />;
    }

    if (isCheckingOnboarding) {
        return <SafeAreaView className="flex-1 bg-background" style={[{ flex: 1, backgroundColor: colors.background }, activeStyle]} />;
    }

    const hour = new Date().getHours();
    const greeting =
        hour < 12
            ? t("home.greetings.morning")
            : hour < 18
                ? t("home.greetings.afternoon")
                : t("home.greetings.evening");

    return (
        <SafeAreaView className="flex-1 bg-background" style={activeStyle} edges={['top', 'left', 'right']}>
            {!engine.isSessionActive && (
                <Animated.View
                    entering={reducedMotion ? undefined : FadeIn.duration(300)}
                    exiting={reducedMotion ? undefined : FadeOut.duration(200)}
                    className={`flex-row justify-between items-center px-6 ${isSmallDevice ? "pt-2 pb-1" : "pt-5 pb-2"} w-full z-10`}
                >
                    <View>
                        <Text className={`text-text font-black ${isSmallDevice ? "text-2xl" : "text-3xl"} tracking-tight leading-none`}>{t("common.appName")}</Text>
                    </View>

                    <View className="flex-row items-center">
                        <AnimatedPressable
                            onPress={() => router.push("/notifications")}
                            hapticMode="light"
                            scaleTo={0.88}
                            className={`${isSmallDevice ? "w-9 h-9 mr-2" : "w-10 h-10 mr-3"} rounded-full bg-surfaceElevated border border-border items-center justify-center shadow-sm`}
                            style={{ elevation: 2 }}
                            accessibilityRole="button"
                            accessibilityLabel={t("home.header.openNotifications")}
                        >
                            <Ionicons name="notifications-outline" size={isSmallDevice ? 18 : 20} color={colors.textSecondary} />

                            {unreadCount > 0 && (
                                <View className="absolute -top-1 -right-1 min-w-[19px] h-[19px] rounded-full bg-accent items-center justify-center px-1 border-[1.5px] border-surfaceElevated">
                                    <Text className="text-accentForeground text-[10px] font-black leading-none">
                                        {unreadCount > 9 ? "9+" : unreadCount}
                                    </Text>
                                </View>
                            )}
                        </AnimatedPressable>

                        <AnimatedPressable
                            onPress={() => router.push("/shop")}
                            hapticMode="light"
                            scaleTo={0.88}
                            className={`flex-row items-center bg-surfaceElevated border border-border px-3.5 py-1.5 rounded-full shadow-sm ${
                                isSmallDevice ? "mr-2" : "mr-3"
                            }`}
                            style={{ elevation: 2 }}
                            accessibilityRole="button"
                            accessibilityLabel={t("home.header.openShop", { balance: formatCoinBalance(totalCoins) })}
                        >
                            <Text style={{ fontSize: 16, marginRight: 6 }}>🪙</Text>
                            <Text className="text-text font-bold text-base">{formatCoinBalance(totalCoins)}</Text>
                        </AnimatedPressable>

                        <AnimatedPressable
                            onPress={() => router.push("/settings")}
                            hapticMode="light"
                            scaleTo={0.88}
                            className={`${isSmallDevice ? "w-9 h-9" : "w-10 h-10"} rounded-full bg-surfaceElevated border border-border items-center justify-center shadow-sm`}
                            style={{ elevation: 2 }}
                            accessibilityRole="button"
                            accessibilityLabel={t("home.header.openSettings")}
                        >
                            <Ionicons name="settings-outline" size={isSmallDevice ? 18 : 20} color={colors.textSecondary} />
                        </AnimatedPressable>
                    </View>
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
                        {(!hasSelectedApps || !hasAllPermissions) ? (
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
                        ) : (
                            <View className={`w-full items-center ${isSmallDevice ? "mt-2 mb-1" : "mt-6 mb-2"}`}>
                                <Text
                                    className={`w-full text-center text-text font-black ${isSmallDevice ? "text-xl" : "text-2xl"} tracking-tight mb-1`}
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.85}
                                >
                                    {greeting}
                                </Text>
                                <Text className={`w-full text-center text-textSecondary ${isSmallDevice ? "text-[13px]" : "text-[15px]"} font-medium`}>
                                    <Text className="text-accent font-bold">{todayTimeString}</Text> {t("home.stats.focusedToday")} · <Text className="text-accent font-bold">{todayStats.today_sessions}</Text> {t("home.stats.session", { count: todayStats.today_sessions })}
                                </Text>
                            </View>
                        )}

                        <View className="flex-1 items-center justify-center">
                            <CentralFocusOrb isActive={false} onStartPress={handleFocusPress} />
                            {(!hasSelectedApps || !hasAllPermissions) && (
                                <Text className={`text-textSecondary text-xs font-medium text-center ${isSmallDevice ? "mt-3" : "mt-6"}`}>
                                    {!hasSelectedApps ? t("home.setup.tapToChooseApps") : t("home.setup.tapToGrantPermissions")}
                                </Text>
                            )}
                        </View>

                        <View className="w-full mt-auto" style={{ marginBottom: isSmallDevice ? 16 : 24 }}>
                            <AnimatedPressable
                                onPress={() => router.push("/(tabs)/apps")}
                                hapticMode="light"
                                scaleTo={0.96}
                                className={`self-center bg-surfaceElevated border border-border rounded-full px-5 ${isSmallDevice ? "py-2.5" : "py-3"} flex-row items-center justify-center shadow-sm`}
                                style={{
                                    elevation: 2,
                                    shadowColor: "#000",
                                    shadowOffset: { width: 0, height: 2 },
                                    shadowOpacity: 0.05,
                                    shadowRadius: 6,
                                }}
                            >
                                <Ionicons name="shield-checkmark" size={16} color={colors.accent} style={{ marginRight: 8 }} />
                                <Text className="text-text font-medium text-sm">
                                    {t("home.blockedPill.count", { count: engine.selectedApps.length })}
                                </Text>
                                <Ionicons name="chevron-forward" size={14} color={colors.textSecondary} style={{ marginLeft: 6, marginTop: 1 }} />
                            </AnimatedPressable>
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

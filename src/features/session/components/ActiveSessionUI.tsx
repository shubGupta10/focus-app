import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { CentralFocusOrb } from "./CentralFocusOrb";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useDynamicReducedMotion } from "@/hooks/useDynamicReducedMotion";
import { formatTimerDisplay } from "@/utils/timeUtils";
import { useAppStore } from "@/store/useAppStore";
import { BlockedAppsModal } from "./modals/BlockedAppsModal";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { CoinIcon } from "@/components/CoinIcon";
import { useFocusEngine } from "@/hooks/useFocusEngine";
import { TakeBreakModal } from "./modals/TakeBreakModal";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import { useTranslation } from "react-i18next";

interface ActiveSessionUIProps {
    onStopPress: () => void;
    startTime: number | null;
    endTime: number | null;
    blockedAppsCount?: number;
    isStrict?: boolean;
    skipsRemaining?: number;
}

export function ActiveSessionUI({ onStopPress, startTime, endTime, blockedAppsCount, isStrict, skipsRemaining }: ActiveSessionUIProps) {
    const { t } = useTranslation();
    const { width, height } = useWindowDimensions();
    const isSmallDevice = width < 380 || height < 740;
    const isBreakActive = useAppStore(state => state.isBreakActive);
    const breakEndTime = useAppStore(state => state.breakEndTime);
    const [breakTimeLeft, setBreakTimeLeft] = useState("00:00");
    const [timeLeft, setTimeLeft] = useState("00:00");
    const [isInfinite, setIsInfinite] = useState(false);
    const [sessionProgress, setSessionProgress] = useState(1);
    const [minuteProgress, setMinuteProgress] = useState(1);
    const [earnedCoins, setEarnedCoins] = useState(0);
    const { colors } = useTheme();
    const reducedMotion = useDynamicReducedMotion();
    const [isBlockedAppsModalVisible, setIsBlockedAppsModalVisible] = useState(false);
    const { startBreak, breaksRemaining } = useFocusEngine();
    const [isBreakModalVisible, setIsBreakModalVisible] = useState(false);
    const availableBreaks = FocusBlocker.getAvailableBreaks?.() ?? [];

    useEffect(() => {
        if (!startTime) return;

        let isStopped = false;

        const infinite = endTime === -1;
        setIsInfinite(infinite);

        const updateTimer = () => {
            const now = Date.now();

            if (isBreakActive && breakEndTime) {
                if (breakEndTime > now) {
                    const breakDiff = Math.max(0, Math.floor((breakEndTime - now) / 1000));
                    setBreakTimeLeft(formatTimerDisplay(breakDiff));
                } else {
                    useAppStore.getState().setBreakState(false, null, 0);
                }
            }

            const store = useAppStore.getState();

            if (infinite) {
                const currentBreakElapsed = isBreakActive && store.breakStartTime
                    ? Math.max(0, now - store.breakStartTime)
                    : 0;
                const focusElapsedMs = Math.max(0, now - startTime - store.totalBreakMs - currentBreakElapsed);
                const elapsedFocusSeconds = Math.floor(focusElapsedMs / 1000);
                const baseCoins = Math.floor(elapsedFocusSeconds / 60);
                setEarnedCoins(isStrict ? Math.floor(baseCoins * 1.5) : baseCoins);

                setTimeLeft(formatTimerDisplay(elapsedFocusSeconds));
                setSessionProgress(1);
                const msInMinute = focusElapsedMs % 60000;
                setMinuteProgress(msInMinute / 60000);
            } else if (endTime && endTime > 0) {
                const remainingFocusMs = isBreakActive && breakEndTime
                    ? Math.max(0, endTime - breakEndTime)
                    : Math.max(0, endTime - now);

                if (remainingFocusMs <= 0) {
                    setTimeLeft("0m 00s");
                    setSessionProgress(0);
                    setMinuteProgress(0);

                    if (!isStopped) {
                        isStopped = true;
                        onStopPress();
                    }
                    return;
                }

                const totalDuration = Math.max(1, (endTime - startTime) - store.totalBreakMs);
                const focusElapsedMs = Math.max(0, totalDuration - remainingFocusMs);
                const elapsedFocusSeconds = Math.floor(focusElapsedMs / 1000);
                const baseCoins = Math.floor(elapsedFocusSeconds / 60);
                setEarnedCoins(isStrict ? Math.floor(baseCoins * 1.5) : baseCoins);

                const totalSeconds = Math.floor(remainingFocusMs / 1000);
                setTimeLeft(formatTimerDisplay(totalSeconds));

                setSessionProgress(Math.max(0, Math.min(1, remainingFocusMs / totalDuration)));

                const msInMinute = remainingFocusMs % 60000;
                const minProg = msInMinute === 0 && remainingFocusMs > 0 ? 1 : msInMinute / 60000;
                setMinuteProgress(Math.max(0, Math.min(1, minProg)));
            }
        };

        updateTimer();
        const interval = setInterval(updateTimer, 500);

        return () => clearInterval(interval);
    }, [startTime, endTime, onStopPress, isBreakActive, breakEndTime]);

    return (
        <View className={`flex-1 items-center justify-between px-6 ${isSmallDevice ? "py-4" : "py-10"} w-full max-w-md mx-auto`}>
            <Animated.View entering={reducedMotion ? undefined : FadeInDown.duration(400).delay(150)} className={`items-center w-full ${isSmallDevice ? "pt-2" : "pt-6"}`}>
                <View className={`flex-row items-center justify-center gap-2.5 ${isSmallDevice ? "mb-3" : "mb-6"}`}>
                    {isStrict && (
                        <View className={`flex-row items-center bg-accent ${isSmallDevice ? "px-3 py-1.5" : "px-4 py-2"} rounded-full`}>
                            <Ionicons name="shield-checkmark" size={isSmallDevice ? 14 : 16} color={colors.accentForeground} style={{ marginRight: 6 }} />
                            <Text className={`text-accentForeground ${isSmallDevice ? "text-[11px]" : "text-[13px]"} font-bold tracking-widest uppercase`}>
                                {t("home.session.strictModeBadge")}
                            </Text>
                        </View>
                    )}

                    {isBreakActive && (
                        <View
                            className={`flex-row items-center ${isSmallDevice ? "px-3 py-1.5" : "px-4 py-2"} rounded-full bg-surfaceElevated border border-border`}
                        >
                            <Ionicons
                                name="cafe-outline"
                                size={isSmallDevice ? 14 : 16}
                                color={colors.textSecondary}
                                style={{ marginRight: 6 }}
                            />
                            <Text
                                className={`${isSmallDevice ? "text-[11px]" : "text-[13px]"} font-bold text-textSecondary`}
                            >
                                {t("home.session.takingABreak")}
                            </Text>
                        </View>
                    )}

                    {!isStrict && !isBreakActive && breaksRemaining > 0 && availableBreaks.length > 0 && (
                        <AnimatedPressable
                            onPress={() => setIsBreakModalVisible(true)}
                            hapticMode="light"
                            scaleTo={0.92}
                            className={`flex-row items-center ${isSmallDevice ? "px-3 py-1.5" : "px-4 py-2"} rounded-full bg-surfaceElevated border border-border`}
                        >
                            <Ionicons
                                name="cafe-outline"
                                size={isSmallDevice ? 14 : 16}
                                color={colors.textSecondary}
                                style={{ marginRight: 6 }}
                            />
                            <Text
                                className={`${isSmallDevice ? "text-[11px]" : "text-[13px]"} font-bold text-textSecondary`}
                            >
                                {t("home.session.takeABreak")}
                            </Text>
                        </AnimatedPressable>
                    )}

                    <AnimatedPressable
                        onPress={() => setIsBlockedAppsModalVisible(true)}
                        hapticMode="light"
                        scaleTo={0.92}
                        className={`flex-row items-center bg-surfaceElevated ${isSmallDevice ? "px-3 py-1.5" : "px-4 py-2"} rounded-full border border-border`}
                    >
                        <Ionicons name="apps-outline" size={isSmallDevice ? 14 : 16} color={colors.textSecondary} style={{ marginRight: 6 }} />
                        <Text className={`text-textSecondary ${isSmallDevice ? "text-[11px]" : "text-[13px]"} font-bold`}>
                            {blockedAppsCount && blockedAppsCount > 0
                                ? t("home.session.blockedAppsCount", { count: blockedAppsCount })
                                : t("home.session.noAppsBlocked")}
                        </Text>
                        <Ionicons name="chevron-forward" size={12} color={colors.textSecondary} style={{ marginLeft: 4 }} />
                    </AnimatedPressable>
                </View>

                <Text className={`text-text ${isSmallDevice ? "text-2xl" : "text-4xl"} font-black tracking-tight text-center mb-1`}>
                    {isBreakActive
                        ? t("home.session.takingABreak")
                        : isStrict
                            ? t("home.session.titleLockedIn")
                            : isInfinite
                                ? t("home.session.titleFlowState")
                                : t("home.session.titleFocusSession")}
                </Text>
                <Text className={`text-textSecondary ${isSmallDevice ? "text-xs" : "text-sm"} font-bold tracking-widest uppercase text-center`}>
                    {isBreakActive
                        ? t("home.session.subtitleBreak")
                        : isInfinite
                            ? t("home.session.subtitleFlow")
                            : t("home.session.subtitleTimed")}
                </Text>
            </Animated.View>

            <View className={`items-center justify-center flex-1 w-full ${isSmallDevice ? "pb-2" : "pb-8"}`}>
                <CentralFocusOrb
                    isActive={true}
                    timeLeft={isBreakActive ? breakTimeLeft : timeLeft}
                    earnedCoins={earnedCoins}
                    sessionProgress={sessionProgress}
                    minuteProgress={minuteProgress}
                    isInfinite={isBreakActive ? false : isInfinite}
                    isStrict={isStrict}
                    skipsRemaining={skipsRemaining ?? 1}
                    onStopPress={onStopPress}
                />

                <Animated.View entering={reducedMotion ? undefined : FadeInDown.duration(400).delay(250)} className={`items-center justify-center ${isSmallDevice ? "mt-4 gap-2" : "mt-12 gap-4"} w-full`}>
                    {!isBreakActive && (
                        <View className="flex-row items-center justify-center">
                            <CoinIcon size={isSmallDevice ? 18 : 22} />
                            <Text className={`text-text font-black ml-2 ${isSmallDevice ? "text-base" : "text-xl"}`}>
                                {t("home.session.coinsEarned", { count: earnedCoins })}
                            </Text>
                        </View>
                    )}

                    <View className="flex-row items-center justify-center">
                        {isStrict && (skipsRemaining ?? 1) <= 0 ? (
                            <>
                                <Ionicons name="lock-closed" size={isSmallDevice ? 14 : 16} color={colors.warning} style={{ marginRight: 6 }} />
                                <Text className={`text-textSecondary ${isSmallDevice ? "text-xs" : "text-sm"} font-medium text-center`}>
                                    {t("home.session.lockedHint")}
                                </Text>
                            </>
                        ) : isStrict && (skipsRemaining ?? 1) > 0 ? (
                            <>
                                <Ionicons name="alert-circle-outline" size={isSmallDevice ? 14 : 16} color={colors.warning} style={{ marginRight: 6 }} />
                                <Text className={`text-textSecondary ${isSmallDevice ? "text-xs" : "text-sm"} font-medium text-center`}>
                                    {t("home.session.emergencySkipHint", { count: skipsRemaining ?? 1 })}
                                </Text>
                            </>
                        ) : (
                            <>
                                <Ionicons name="finger-print-outline" size={isSmallDevice ? 14 : 16} color={colors.textSecondary} style={{ marginRight: 6 }} />
                                <Text className={`text-textSecondary ${isSmallDevice ? "text-xs" : "text-sm"} font-medium text-center`}>
                                    {t("home.session.holdToEndHint")}
                                </Text>
                            </>
                        )}
                    </View>
                </Animated.View>
            </View>

            <BlockedAppsModal
                visible={isBlockedAppsModalVisible}
                onClose={() => setIsBlockedAppsModalVisible(false)}
                isStrict={isStrict}
            />

            <TakeBreakModal
                visible={isBreakModalVisible}
                onClose={() => setIsBreakModalVisible(false)}
                onStartBreak={(duration) => startBreak(duration)}
                availablePresets={availableBreaks}
            />
        </View>
    );
}

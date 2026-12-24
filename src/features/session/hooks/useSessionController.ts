import { useFocusEngine } from "@/hooks/useFocusEngine";
import { useSettings } from "@/hooks/useSettings";
import { useStrictMode } from "@/hooks/useStrictMode";
import { useUserStats } from "@/hooks/useUserStats";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, AppState } from "react-native";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import { useSQLiteContext } from "expo-sqlite";
import { addNotification } from "@/hooks/useNotifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAppStore } from "@/store/useAppStore";
import { usePermissions } from "@/hooks/usePermissions";
import { analytics, bucketCount, bucketPercent, bucketStreak } from "@/utils/analytics";
import i18n from "@/i18n";
import { isPlausibleSessionDuration } from "@/utils/timeUtils";


export function useSessionController() {
    const db = useSQLiteContext();
    const engine = useFocusEngine();
    const { savedCompletedSession, todayStats, refreshStats } = useUserStats();
    const { skipsRemaining, resetCountdownText, consumeEmergencySkip } = useStrictMode();
    const { getSetting } = useSettings();
    const { allPermissionsGranted, checkPermissions } = usePermissions();

    const [showPermission, setShowPermission] = useState(false);
    const [isTimerModalVisible, setIsTimerModalVisible] = useState(false);
    const [isEndModalVisible, setIsEndModalVisible] = useState(false);
    const [sessionResult, setSessionResult] = useState<{
        type: "completed" | "canceled";
        coins: number;
        durationSeconds: number;
        isStrict?: boolean;
    } | null>(null);

    const isSavingSession = useRef(false);
    const lastProcessedEndTime = useRef<number | null>(null);

    const {
        sessionStartTime,
        sessionEndTime,
        isStrictSession,
        stopSession,
        selectedApps,
        loadSelectedApps,
        startSession,
    } = engine;

    const playCompletionFeedback = useCallback(async (isSuccess: boolean) => {
        try {
            const hapticsEnabled = await getSetting("haptics_enabled") !== "false";

            if (hapticsEnabled) {
                await Haptics.notificationAsync(
                    isSuccess
                        ? Haptics.NotificationFeedbackType.Success
                        : Haptics.NotificationFeedbackType.Warning
                );
            }
        } catch (error) {
            console.error("Failed to play feedback", error);
        }
    }, [getSetting]);

    const handleCompleteSession = useCallback(async () => {
        if (isSavingSession.current) return;
        isSavingSession.current = true;

        try {
            const completed = await FocusBlocker.getPendingCompletedSession();

            let durationSeconds = 0;
            let wasStrict = false;
            let endTimeMs: number | undefined = undefined;
            let startTimeMs: number | undefined = undefined;
            let targetDurationMs: number | undefined = undefined;

            let discardedInvalidCompleted = false;

            if (completed && isPlausibleSessionDuration(completed.durationSeconds, completed.endTime)) {
                durationSeconds = completed.durationSeconds;
                wasStrict = completed.isStrict;
                endTimeMs = completed.endTime;
                startTimeMs =
                    typeof completed.startTime === "number" && completed.startTime > 0
                        ? completed.startTime
                        : undefined;
                targetDurationMs =
                    typeof completed.targetDurationMs === "number"
                        ? completed.targetDurationMs
                        : undefined;
            } else if (completed) {
                discardedInvalidCompleted = true;
                console.warn("[Session] Discarding invalid pending completed session", completed);
                try {
                    await FocusBlocker.clearCompletedSession();
                } catch (e) {
                    console.error("Failed to clear invalid completed session", e);
                }
            }

            if (
                durationSeconds <= 0 &&
                sessionStartTime &&
                sessionStartTime > 0 &&
                sessionEndTime &&
                sessionEndTime > 0
            ) {
                const store = useAppStore.getState();
                const effectiveEndTime = sessionEndTime;
                if (Date.now() >= effectiveEndTime) {
                    const pureFocusSeconds = Math.max(0, Math.floor(((sessionEndTime - sessionStartTime) - store.totalBreakMs) / 1000));
                    if (isPlausibleSessionDuration(pureFocusSeconds, effectiveEndTime)) {
                        durationSeconds = pureFocusSeconds;
                        wasStrict = isStrictSession;
                        endTimeMs = effectiveEndTime;
                    }
                }
            }

            if (durationSeconds > 0) {
                if (endTimeMs && lastProcessedEndTime.current === endTimeMs) {
                    await stopSession();
                    return;
                }
                if (endTimeMs) {
                    lastProcessedEndTime.current = endTimeMs;
                }

                const { earnedCoins, newStreak } = await savedCompletedSession(durationSeconds, wasStrict, endTimeMs);
                const minutes = Math.max(1, Math.floor(durationSeconds / 60));

                let blockCount = 0;
                try {
                    const blockedFrom =
                        startTimeMs ??
                        (endTimeMs ? endTimeMs - durationSeconds * 1000 : Date.now() - durationSeconds * 1000);

                    const blockedRows = await db.getAllAsync<{ count: number }>(
                        ` SELECT COUNT(*) as count FROM blocked_attempts WHERE timestamp >= ? AND timestamp <= ?`,
                        [blockedFrom, endTimeMs || Date.now()]
                    );
                    blockCount = blockedRows[0]?.count ?? 0;
                } catch (error) {
                    console.error("Failed to check blocked attempts:", error);
                }

                const resolvedTargetMs =
                    targetDurationMs !== undefined
                        ? targetDurationMs
                        : sessionStartTime && sessionStartTime > 0 && sessionEndTime && sessionEndTime > 0
                            ? Math.max(0, sessionEndTime - sessionStartTime - useAppStore.getState().totalBreakMs)
                            : 0;
                const targetSeconds = resolvedTargetMs > 0 ? resolvedTargetMs / 1000 : 0;

                analytics.track("session_completed", {
                    duration_minutes: minutes,
                    is_strict: wasStrict,
                    coins_earned: earnedCoins,
                    blocks_count_bucket: bucketCount(blockCount),
                    streak_bucket: bucketStreak(newStreak),
                    ...(targetSeconds > 0 ? {
                        target_minutes: Math.round(targetSeconds / 60),
                        completion_pct_bucket: bucketPercent(Math.min(100, Math.round((durationSeconds / targetSeconds) * 100))),
                    } : {}),
                });

                await addNotification(db, {
                    id: `session_${endTimeMs || Date.now()}`,
                    type: "session",
                    title: wasStrict ? i18n.t("notifications.generated.sessionStrictTitle") : i18n.t("notifications.generated.sessionNormalTitle"),
                    description: i18n.t("notifications.generated.sessionDescription", { count: minutes, minutes, coins: earnedCoins }),
                    timestamp: endTimeMs || Date.now(),
                    action_label: null,
                    action_url: null,
                })

                if (blockCount > 0) {
                    await addNotification(db, {
                        id: `defense_${endTimeMs || Date.now()}`,
                        type: "defense",
                        title: i18n.t("notifications.generated.defenseTitle", { count: blockCount }),
                        description: i18n.t("notifications.generated.defenseDescription", { count: blockCount }),
                        timestamp: (endTimeMs || Date.now()) + 1,
                        action_label: null,
                        action_url: null,
                    })
                }

                try {
                    await FocusBlocker.clearCompletedSession();
                } catch (e) {
                    console.error("Failed to clear native bookmark", e);
                }

                setSessionResult({
                    type: "completed",
                    coins: earnedCoins,
                    durationSeconds,
                    isStrict: wasStrict,
                });
                playCompletionFeedback(true);

                const currentNative = FocusBlocker.getActiveSession();

                if (!currentNative || !currentNative.isActive) {
                    await stopSession();
                } else {
                    await AsyncStorage.removeItem("active_session");
                    useAppStore.getState().clearSession();
                }

            } else if (discardedInvalidCompleted) {
                const currentNative = FocusBlocker.getActiveSession();
                if (!currentNative || !currentNative.isActive) {
                    await stopSession();
                }
            }
        } catch (error) {
            console.error("Failed to complete session", error);
        } finally {
            isSavingSession.current = false;
        }
    }, [db, isStrictSession, playCompletionFeedback, savedCompletedSession, sessionEndTime, sessionStartTime, stopSession]);

    const handleCompleteRef = useRef(handleCompleteSession);

    useEffect(() => {
        handleCompleteRef.current = handleCompleteSession;
    }, [handleCompleteSession]);

    useEffect(() => {
        void Promise.resolve().then(() => handleCompleteRef.current());

        const subscription = AppState.addEventListener("change", (nextAppState) => {
            if (nextAppState === "active") {
                void handleCompleteRef.current();
            }
        });

        return () => subscription.remove();
    }, []);

    useEffect(() => {
        const effectiveEndTime = sessionEndTime && sessionEndTime > 0 ? sessionEndTime : null;
        if (!engine.isSessionActive && sessionStartTime && effectiveEndTime && Date.now() >= effectiveEndTime) {
            void Promise.resolve().then(() => handleCompleteSession());
        }
    }, [engine.isSessionActive, sessionStartTime, sessionEndTime, handleCompleteSession]);

    const confirmEndSession = async () => {
        if (isSavingSession.current) return;
        isSavingSession.current = true;

        try {
            setIsEndModalVisible(false);
            if (engine.sessionStartTime && engine.sessionStartTime > 0) {
                const now = Date.now();
                const store = useAppStore.getState();
                let durationSeconds: number;
                if (store.isBreakActive) {
                    const breakStart = store.breakStartTime ?? (store.breakEndTime && store.breakDurationMs ? store.breakEndTime - store.breakDurationMs : now);
                    durationSeconds = Math.max(0, Math.floor((breakStart - engine.sessionStartTime) / 1000));
                } else {
                    durationSeconds = Math.max(0, Math.floor((now - engine.sessionStartTime - store.totalBreakMs) / 1000));
                }
                if (!isPlausibleSessionDuration(durationSeconds, now)) {
                    durationSeconds = 0;
                }
                const wasStrict = engine.isStrictSession;
                const isCountdown = engine.sessionEndTime && engine.sessionEndTime > 0;

                if (isCountdown) {
                    if (wasStrict) {
                        await consumeEmergencySkip();
                    }

                    const elapsedMinutes = Math.floor(durationSeconds / 60);
                    const targetMs = engine.sessionEndTime && engine.sessionStartTime ? engine.sessionEndTime - engine.sessionStartTime : 0;
                    const targetMinutes = targetMs > 0 ? Math.round(targetMs / 60000) : 0;

                    analytics.track("session_cancelled", {
                        elapsed_minutes: elapsedMinutes,
                        target_minutes: targetMinutes,
                        is_strict: wasStrict,
                        reason: wasStrict ? "emergency_skip" : "hold_to_cancel",
                        ...(targetMs > 0 ? {
                            elapsed_pct_bucket: bucketPercent(Math.min(100, Math.round((durationSeconds * 1000 / targetMs) * 100))),
                        } : {}),
                    })

                    setSessionResult({
                        type: "canceled",
                        coins: 0,
                        durationSeconds,
                        isStrict: wasStrict,
                    });
                    playCompletionFeedback(false);
                } else if (durationSeconds > 0) {
                    const { earnedCoins, newStreak } = await savedCompletedSession(durationSeconds, false);

                    let blockCount = 0;
                    try {
                        const blockedFrom = sessionStartTime && sessionStartTime > 0 ? sessionStartTime : Date.now() - durationSeconds * 1000;
                        const blockedRows = await db.getAllAsync<{ count: number }>(
                            ` SELECT COUNT(*) as count FROM blocked_attempts WHERE timestamp >= ? AND timestamp <= ?`,
                            [blockedFrom, Date.now()]
                        );
                        blockCount = blockedRows[0]?.count ?? 0;
                    } catch (error) {
                        console.error("Failed to check blocked attempts:", error);
                    }

                    analytics.track("session_completed", {
                        duration_minutes: Math.max(1, Math.floor(durationSeconds / 60)),
                        is_strict: false,
                        coins_earned: earnedCoins,
                        blocks_count_bucket: bucketCount(blockCount),
                        streak_bucket: bucketStreak(newStreak),
                    });

                    setSessionResult({
                        type: "completed",
                        coins: earnedCoins,
                        durationSeconds,
                        isStrict: false,
                    });
                    playCompletionFeedback(true);
                }
            }
            await engine.stopSession();
        } finally {
            isSavingSession.current = false;
        }
    };

    const hasAllPermissions = allPermissionsGranted;
    const hasSelectedApps = engine.selectedApps.length > 0;

    const handleFocusPress = () => {
        if (engine.isSessionActive) {
            const effectiveEndTime = engine.sessionEndTime && engine.sessionEndTime > 0 ? engine.sessionEndTime : null;
            if (effectiveEndTime && Date.now() >= effectiveEndTime) {
                handleCompleteSession();
                return;
            }

            if (engine.isStrictSession && skipsRemaining <= 0) {
                Alert.alert(
                    i18n.t("home.session.strictActiveAlertTitle"),
                    i18n.t("home.session.strictActiveAlertBody", { resetCountdown: resetCountdownText })
                );
                return;
            }

            setIsEndModalVisible(true);
            return;
        }

        if (!hasSelectedApps) {
            router.push("/(tabs)/apps");
            return;
        }

        if (!allPermissionsGranted) {
            setShowPermission(true);
            return;
        }

        setIsTimerModalVisible(true);
    };

    const handleClosePermissionModal = () => {
        setShowPermission(false);
        checkPermissions();
        if (hasSelectedApps && allPermissionsGranted) {
            setIsTimerModalVisible(true);
        }
    };

    const handleWidgetStartPress = useCallback(async (): Promise<boolean> => {
        try {
            const store = useAppStore.getState();
            if (store.isSessionActive) return true;

            const nativeSession = FocusBlocker.getActiveSession();
            if (nativeSession && nativeSession.isActive) return true;

            const rows = await db.getAllAsync<{ package_name: string }>("SELECT package_name FROM selected_apps");
            if (rows.length === 0) {
                router.push("/(tabs)/apps");
                return true;
            }

            if (selectedApps.length === 0) {
                await loadSelectedApps();
                return false;
            }

            const granted =
                FocusBlocker.hasUsagePermission() &&
                FocusBlocker.hasOverlayPermission() &&
                FocusBlocker.hasBatteryPermission();
            if (!granted) {
                setShowPermission(true);
                return true;
            }

            const defaultTimerVal = await getSetting("default_timer");
            const parsed = defaultTimerVal !== null ? parseInt(defaultTimerVal, 10) : 25;
            const durationMinutes =
                Number.isFinite(parsed) && (parsed > 0 || parsed === -1) ? parsed : 25;

            await startSession(durationMinutes, false);
            return true;
        } catch (error) {
            console.error("Failed to auto-start session from widget", error);
            return true;
        }
    }, [db, selectedApps.length, loadSelectedApps, startSession, getSetting]);

    return {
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
        handleCompleteSession,
        confirmEndSession,
        handleFocusPress,
        handleClosePermissionModal,
        handleWidgetStartPress,
        skipsRemaining,
        resetCountdownText,
        todayStats,
        refreshStats,
        checkPermissions
    };
}

import { useSettings } from "@/hooks/useSettings";
import { useCallback, useEffect, useState } from "react";
import { AppState } from "react-native";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";

export function getNextMondayMidnight(): number {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const daysUntilMonday = ((1 - dayOfWeek + 7) % 7) || 7;
    const nextMonday = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + daysUntilMonday,
        0,
        0,
        0,
        0
    );
    return nextMonday.getTime();
}

export function formatResetCountdown(resetTimestamp: number, translate: (key: string, opts?: any) => string = (k, o) => i18n.t(k, o) as string): string {
    const now = Date.now();
    const diffMs = resetTimestamp - now;

    if (diffMs <= 0) return translate("common.time.renewsToday");

    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (days === 1) return translate("common.time.renewsTomorrow");
    if (days <= 6) return translate("common.time.renewsInDays", { count: days });
    return translate("common.time.renewsMonday");
}

export function useStrictMode() {
    const { t } = useTranslation();
    const { getSetting, setSetting } = useSettings();
    const [skipsRemaining, setSkipsRemaining] = useState<number>(1);
    const [nextResetTimestamp, setNextResetTimestamp] = useState<number>(0);
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const fetchWeeklyResetState = useCallback(async () => {
        const rawSkips = await getSetting("strict_skips_remaining");
        const rawReset = await getSetting("strict_skips_reset_timestamp");
        const now = Date.now();

        let resetTime = rawReset ? parseInt(rawReset, 10) : 0;
        let currentSkips = rawSkips !== null ? parseInt(rawSkips, 10) : 1;

        if (!resetTime || now >= resetTime) {
            currentSkips = 1;
            resetTime = getNextMondayMidnight();

            await setSetting("strict_skips_remaining", "1");
            await setSetting("strict_skips_reset_timestamp", resetTime.toString());
        }

        return { currentSkips, resetTime };
    }, [getSetting, setSetting]);

    const checkAndApplyWeeklyReset = useCallback(async () => {
        try {
            const { currentSkips, resetTime } = await fetchWeeklyResetState();
            setSkipsRemaining(currentSkips);
            setNextResetTimestamp(resetTime);
        } catch (error) {
            console.error("Error checking strict mode reset:", error);
        } finally {
            setIsLoading(false);
        }
    }, [fetchWeeklyResetState]);

    useEffect(() => {
        let cancelled = false;
        fetchWeeklyResetState()
            .then(({ currentSkips, resetTime }) => {
                if (cancelled) return;
                setSkipsRemaining(currentSkips);
                setNextResetTimestamp(resetTime);
            })
            .catch((error) => {
                console.error("Error checking strict mode reset:", error);
            })
            .finally(() => {
                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        const subscription = AppState.addEventListener("change", (state) => {
            if (state === "active") {
                void checkAndApplyWeeklyReset();
            }
        });

        return () => {
            cancelled = true;
            subscription.remove();
        };
    }, [fetchWeeklyResetState, checkAndApplyWeeklyReset]);

    const consumeEmergencySkip = useCallback(async (): Promise<boolean> => {
        if (skipsRemaining <= 0) {
            return false;
        }

        const newSkips = 0;
        setSkipsRemaining(newSkips);
        await setSetting("strict_skips_remaining", newSkips.toString());
        return true;
    }, [skipsRemaining, setSetting]);

    const resetCountdownText = formatResetCountdown(nextResetTimestamp, (k, o) => t(k, o) as string);

    return {
        skipsRemaining,
        nextResetTimestamp,
        resetCountdownText,
        isLoading,
        consumeEmergencySkip,
        refreshStrictMode: checkAndApplyWeeklyReset,
    };
}

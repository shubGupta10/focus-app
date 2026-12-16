import { getStreakDetails, StreakDetailsResult } from "@/features/stats/db/statsRepository";
import { useAppStore } from "@/store/useAppStore";
import { useUserStats } from "@/hooks/useUserStats";
import * as Haptics from "expo-haptics";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { STREAK_MILESTONES, StreakMilestone } from "../data/streakMilestones";
import { claimStreakMilestone, getClaimedMilestones, restoreStreakWithShield } from "../db/streakRepository";
import { analytics, bucketStreak } from "@/utils/analytics";

const INITIAL_DETAILS: StreakDetailsResult = {
    currentStreak: 0,
    longestStreak: 0,
    isCompletedToday: false,
    streakShields: 0,
    restorableStreak: 0,
    restorableUntil: 0,
    last7Days: [],
};

export function useStreakController() {
    const db = useSQLiteContext();
    const { refreshStats } = useUserStats();

    const [details, setDetails] = useState<StreakDetailsResult>(INITIAL_DETAILS);
    const [claimedIds, setClaimedIds] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);
    const [claimingId, setClaimingId] = useState<string | null>(null);
    const [isRestoreModalVisible, setIsRestoreModalVisible] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);

    const loadStreakData = useCallback(async () => {
        try {
            const [streakData, claimed] = await Promise.all([
                getStreakDetails(db),
                getClaimedMilestones(db),
            ]);
            setDetails(streakData);
            setClaimedIds(claimed);
        } finally {
            setIsLoading(false);
        }
    }, [db]);

    useFocusEffect(
        useCallback(() => {
            void loadStreakData();
        }, [loadStreakData])
    );

    const bestStreak = Math.max(details.currentStreak, details.longestStreak);
    const reachedCount = STREAK_MILESTONES.filter((m) => bestStreak >= m.days).length;
    const nextMilestone =
        STREAK_MILESTONES.find((m) => m.days > bestStreak) ?? null;

    const handleClaimMilestone = useCallback(async (milestone: StreakMilestone) => {
        if (claimingId) return;
        setClaimingId(milestone.id);
        try {
            const ok = await claimStreakMilestone(db, milestone);
            if (ok) {
                analytics.track("streak_milestone_claimed", { milestone: milestone.days });

                if (useAppStore.getState().hapticsEnabled) {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
                }
                await loadStreakData();
                await refreshStats();
            }
        } finally {
            setClaimingId(null);
        }
    }, [claimingId, db, loadStreakData, refreshStats]);

    const handleConfirmRestore = useCallback(async () => {
        if (isRestoring) return;
        setIsRestoring(true);
        try {
            const restored = await restoreStreakWithShield(db);
            if (restored !== null) {
                analytics.track("streak_shield_used", { streak_bucket: bucketStreak(restored) });

                if (useAppStore.getState().hapticsEnabled) {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
                }
                setIsRestoreModalVisible(false);
                await loadStreakData();
                await refreshStats();
            }
        } finally {
            setIsRestoring(false);
        }
    }, [db, isRestoring, loadStreakData, refreshStats]);

    return {
        details,
        claimedIds,
        isLoading,
        claimingId,
        bestStreak,
        reachedCount,
        nextMilestone,
        isRestoreModalVisible,
        isRestoring,
        openRestoreModal: () => setIsRestoreModalVisible(true),
        closeRestoreModal: () => setIsRestoreModalVisible(false),
        handleClaimMilestone,
        handleConfirmRestore,
    };
}
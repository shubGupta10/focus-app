import { SQLiteDatabase } from "expo-sqlite";
import { getTodayDateString } from "@/utils/timeUtils";
import { StreakMilestone } from "../data/streakMilestones";

export async function getClaimedMilestones(db: SQLiteDatabase): Promise<Set<string>> {
    try {
        const rows = await db.getAllAsync<{ milestone_id: string }>(
            "SELECT milestone_id FROM streak_claims"
        );
        return new Set(rows.map((r) => r.milestone_id));
    } catch (error) {
        console.error("Failed to load claimed milestones:", error);
        return new Set();
    }
}

export async function claimStreakMilestone(
    db: SQLiteDatabase,
    milestone: StreakMilestone
): Promise<boolean> {
    try {
        let claimed = false;

        await db.withTransactionAsync(async () => {
            const stats = await db.getFirstAsync<{ current_streak: number; longest_streak: number }>(
                "SELECT current_streak, longest_streak FROM user_stats WHERE id = 1"
            );
            const bestStreak = Math.max(stats?.current_streak ?? 0, stats?.longest_streak ?? 0);
            if (bestStreak < milestone.days) return;

            const insertResult = await db.runAsync(
                "INSERT OR IGNORE INTO streak_claims (milestone_id, claimed_at) VALUES (?, ?)",
                [milestone.id, Date.now()]
            );
            if (insertResult.changes === 0) return;

            if (milestone.type === "coins") {
                await db.runAsync(
                    "UPDATE user_stats SET total_coins = total_coins + ? WHERE id = 1",
                    [milestone.amount]
                );
            } else if (milestone.type === "shield") {
                await db.runAsync(
                    "UPDATE user_stats SET streak_shields = streak_shields + 1 WHERE id = 1"
                );
            } else if (milestone.type === "animation") {
                await db.runAsync(
                    "INSERT OR IGNORE INTO shop_purchases (item_id, purchased_at) VALUES (?, ?)",
                    [milestone.itemId, Date.now()]
                );
            }

            claimed = true;
        });

        return claimed;
    } catch (error) {
        console.error("Failed to claim streak milestone:", error);
        return false;
    }
}

export async function restoreStreakWithShield(db: SQLiteDatabase): Promise<number | null> {
    try {
        let restoredStreak: number | null = null;

        await db.withTransactionAsync(async () => {
            const stats = await db.getFirstAsync<{
                current_streak: number;
                longest_streak: number;
                last_active_date: string | null;
                streak_shields: number;
                restorable_streak: number;
                restorable_until: number;
            }>(
                "SELECT current_streak, longest_streak, last_active_date, streak_shields, restorable_streak, restorable_until FROM user_stats WHERE id = 1"
            );

            if (!stats) return;
            if ((stats.streak_shields ?? 0) <= 0 || (stats.restorable_streak ?? 0) <= 0) return;
            if (Date.now() > (stats.restorable_until ?? 0)) return;

            const todayStr = getTodayDateString();
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

            const alreadyFocusedToday = stats.last_active_date === todayStr;
            const targetStreak = alreadyFocusedToday
                ? Math.max(stats.restorable_streak + 1, stats.current_streak)
                : Math.max(stats.restorable_streak, stats.current_streak);
            const nextLastActive = alreadyFocusedToday ? todayStr : yesterdayStr;
            const nextLongest = Math.max(stats.longest_streak, targetStreak);

            const updateResult = await db.runAsync(
                `UPDATE user_stats
                 SET current_streak = ?,
                     longest_streak = ?,
                     last_active_date = ?,
                     streak_shields = streak_shields - 1,
                     restorable_streak = 0,
                     restorable_until = 0
                 WHERE id = 1 AND streak_shields > 0`,
                [targetStreak, nextLongest, nextLastActive]
            );

            if (updateResult.changes > 0) {
                restoredStreak = targetStreak;
            }
        });

        return restoredStreak;
    } catch (error) {
        console.error("Failed to restore streak with shield:", error);
        return null;
    }
}


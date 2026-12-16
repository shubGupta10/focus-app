import AsyncStorage from "@react-native-async-storage/async-storage";
import { SQLiteDatabase } from "expo-sqlite";
import { getTodayDateString, isPlausibleSessionDuration } from "../../../utils/timeUtils";

export type UserStats = {
    total_coins: number;
    current_streak: number;
    longest_streak: number;
    last_active_date: string | null;
    total_focus_seconds: number;
    streak_shields?: number;
    restorable_streak?: number;
    restorable_until?: number;
}

export type TodayStats = {
    today_focus_seconds: number;
    today_sessions: number;
    today_coins: number;
}

export interface SessionHistoryItem {
    id: number;
    start_time: number;
    duration_seconds: number;
    coins_earned: number;
    is_strict: number;
    session_date: string;
}

export interface BlockedAttemptItem {
    id: number;
    package_name: string;
    timestamp: number;
}

export interface DayBlockedApp {
    package_name: string;
    count: number;
}
export interface DayDetailsResult {
    sessions: SessionHistoryItem[];
    blockedApps: DayBlockedApp[];
}

export interface Last7DayItem {
    dateStr: string;
    dayLabel: string;
    dayKey: "su" | "mo" | "tu" | "we" | "th" | "fr" | "sa";
    completed: boolean;
    isToday: boolean;
}

export interface StreakDetailsResult {
    currentStreak: number;
    longestStreak: number;
    isCompletedToday: boolean;
    streakShields: number;
    restorableStreak: number;
    restorableUntil: number;
    last7Days: Last7DayItem[];
}

export type StreakBreakSignal = {
    previousStreak: number;
    lastActiveDate: string | null;
    hadRestoreWindow: boolean;
};

const PENDING_STREAK_BREAK_KEY = "pending_streak_break_signal";

let pendingStreakBreak: StreakBreakSignal | null = null;
let breakSignalPersistenceChecked = false;

export async function consumeStreakBreakSignal(): Promise<StreakBreakSignal | null> {
    const inMemory = pendingStreakBreak;
    pendingStreakBreak = null;

    if (inMemory) {
        breakSignalPersistenceChecked = true;
        try {
            await AsyncStorage.removeItem(PENDING_STREAK_BREAK_KEY);
        } catch (error) {
            console.warn("Failed to clear pending streak break signal:", error);
        }
        return inMemory;
    }

    if (breakSignalPersistenceChecked) {
        return null;
    }
    breakSignalPersistenceChecked = true;

    try {
        const stored = await AsyncStorage.getItem(PENDING_STREAK_BREAK_KEY);
        if (!stored) return null;
        await AsyncStorage.removeItem(PENDING_STREAK_BREAK_KEY);
        const parsed = JSON.parse(stored) as Partial<StreakBreakSignal> | null;
        if (!parsed || typeof parsed.previousStreak !== "number") return null;
        return {
            previousStreak: parsed.previousStreak,
            lastActiveDate: typeof parsed.lastActiveDate === "string" ? parsed.lastActiveDate : null,
            hadRestoreWindow: parsed.hadRestoreWindow === true,
        };
    } catch (error) {
        console.warn("Failed to read pending streak break signal:", error);
        return null;
    }
}

export async function getUserStats(db: SQLiteDatabase): Promise<UserStats> {
    const stats = await db.getFirstAsync<UserStats>("SELECT * FROM user_stats WHERE id = 1");

    if (!stats) {
        return {
            total_coins: 0,
            current_streak: 0,
            longest_streak: 0,
            last_active_date: null,
            total_focus_seconds: 0,
            streak_shields: 0,
            restorable_streak: 0,
            restorable_until: 0,
        };
    }

    const todayStr = getTodayDateString();
    const toLocalStr = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = toLocalStr(yesterday);

    const isStreakAlive = stats.last_active_date === todayStr || stats.last_active_date === yesterdayStr;
    const now = Date.now();

    if (stats.current_streak > 0 && !isStreakAlive) {
        let restorableUntil = 0;
        if (stats.last_active_date) {
            const [y, m, d] = stats.last_active_date.split("-").map(Number);
            restorableUntil = new Date(y, m - 1, d, 0, 0, 0, 0).getTime() + 8 * 86400000;
        }

        const canRestoreWithinWindow = restorableUntil > 0 && now <= restorableUntil;
        const nextRestorableStreak = canRestoreWithinWindow ? stats.current_streak : 0;
        const nextRestorableUntil = canRestoreWithinWindow ? restorableUntil : 0;

        await db.runAsync(
            "UPDATE user_stats SET current_streak = 0, restorable_streak = ?, restorable_until = ? WHERE id = 1",
            [nextRestorableStreak, nextRestorableUntil]
        );

        const signal: StreakBreakSignal = {
            previousStreak: stats.current_streak,
            lastActiveDate: stats.last_active_date,
            hadRestoreWindow: canRestoreWithinWindow,
        };
        pendingStreakBreak = signal;
        breakSignalPersistenceChecked = true;
        try {
            await AsyncStorage.setItem(PENDING_STREAK_BREAK_KEY, JSON.stringify(signal));
        } catch (error) {
            console.warn("Failed to persist streak break signal:", error);
        }

        return {
            ...stats,
            current_streak: 0,
            restorable_streak: nextRestorableStreak,
            restorable_until: nextRestorableUntil,
        };
    }

    const existingRestorable = stats.restorable_streak ?? 0;
    const existingUntil = stats.restorable_until ?? 0;
    if (existingRestorable > 0 && (now > existingUntil || stats.current_streak >= existingRestorable)) {
        await db.runAsync(
            "UPDATE user_stats SET restorable_streak = 0, restorable_until = 0 WHERE id = 1"
        );
        return {
            ...stats,
            restorable_streak: 0,
            restorable_until: 0,
        };
    }

    return stats;
}

export async function recordSession(db: SQLiteDatabase, durationSeconds: number, isStrict: boolean = false, endTimeMs?: number): Promise<{ earnedCoins: number, newStreak: number }> {
    if (!isPlausibleSessionDuration(durationSeconds, endTimeMs)) {
        console.warn("[Stats] Rejected implausible session duration", { durationSeconds, endTimeMs });
        return { earnedCoins: 0, newStreak: 0 };
    }

    let finalEarnedCoins = 0;
    let finalNewStreak = 0;

    await db.withTransactionAsync(async () => {

        const baseCoins = Math.floor(durationSeconds / 60);
        const earnedCoins = isStrict ? Math.floor(baseCoins * 1.5) : baseCoins;

        const finalEndTime = (endTimeMs && endTimeMs > 0) ? endTimeMs : Date.now();
        const finalStartTime = finalEndTime - (durationSeconds * 1000);

        const sessionDateObj = new Date(finalEndTime);
        const sessionDateString = new Date(sessionDateObj.getTime() - sessionDateObj.getTimezoneOffset() * 60000).toISOString().split("T")[0];

        const yesterdayDate = new Date(sessionDateObj.getTime() - 24 * 60 * 60 * 1000);
        const yesterdayString = new Date(yesterdayDate.getTime() - yesterdayDate.getTimezoneOffset() * 60000).toISOString().split("T")[0];

        const currentStats = await getUserStats(db);
        let newStreak = currentStats.current_streak;

        if (currentStats.last_active_date === sessionDateString) {
            newStreak = currentStats.current_streak;
        } else if (currentStats.last_active_date === yesterdayString) {
            newStreak += 1;
        } else {
            newStreak = 1;
        }

        const newLongestStreak = Math.max(currentStats.longest_streak, newStreak);

        await db.runAsync(
            `INSERT INTO sessions (start_time, end_time, duration_seconds, is_completed, coins_earned, is_strict, session_date)
        VALUES(?, ?, ?, ?, ?, ?, ?)`,
            [
                finalStartTime,
                finalEndTime,
                durationSeconds,
                1,
                earnedCoins,
                isStrict ? 1 : 0,
                sessionDateString,
            ]
        );

        const newTotalCoins = currentStats.total_coins + earnedCoins;
        const newTotalFocus = currentStats.total_focus_seconds + durationSeconds;

        await db.runAsync(
            `UPDATE user_stats SET 
            total_coins = ?, 
            current_streak = ?, 
            longest_streak = ?, 
            last_active_date = ?, 
            total_focus_seconds = ? 
        WHERE id = 1`,
            [newTotalCoins, newStreak, newLongestStreak, sessionDateString, newTotalFocus]
        );

        finalEarnedCoins = earnedCoins;
        finalNewStreak = newStreak;
    });

    return {
        earnedCoins: finalEarnedCoins,
        newStreak: finalNewStreak,
    }
}

export async function getTodayStats(db: SQLiteDatabase): Promise<TodayStats> {
    const today = getTodayDateString();

    const result = await db.getFirstAsync<{
        today_focus_seconds: number,
        today_sessions: number,
        today_coins: number
    }>(
        `SELECT 
            COALESCE(SUM(duration_seconds), 0) as today_focus_seconds,
            COUNT(id) as today_sessions,
            COALESCE(SUM(coins_earned), 0) as today_coins
         FROM sessions 
         WHERE session_date = ? AND is_completed = 1`,
        [today]
    );

    return result || { today_focus_seconds: 0, today_sessions: 0, today_coins: 0 };
}

export async function getRecentSessions(db: SQLiteDatabase, limit: number = 4): Promise<SessionHistoryItem[]> {
    const results = await db.getAllAsync<SessionHistoryItem>(
        `SELECT id, start_time, duration_seconds, coins_earned, is_strict, session_date 
         FROM sessions 
         WHERE is_completed = 1 
         ORDER BY start_time DESC 
         LIMIT ?`,
        [limit]
    );
    return results || [];
}

export async function getTotalSessionsCount(db: SQLiteDatabase): Promise<number> {
    const result = await db.getFirstAsync<{ total_sessions: number }>(
        `SELECT COUNT(id) as total_sessions FROM sessions WHERE is_completed = 1`
    );
    return result?.total_sessions ?? 0;
}

export async function getRecentBlockedAttempts(db: SQLiteDatabase, limit: number = 5): Promise<BlockedAttemptItem[]> {
    const results = await db.getAllAsync<BlockedAttemptItem>(
        `SELECT id, package_name, timestamp 
         FROM blocked_attempts 
         ORDER BY timestamp DESC 
         LIMIT ?`,
        [limit]
    );
    return results || [];
}

export async function getTodayBlockedAttempts(db: SQLiteDatabase, limit: number = 10): Promise<BlockedAttemptItem[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startMillis = today.getTime();

    const results = await db.getAllAsync<BlockedAttemptItem>(
        `SELECT id, package_name, timestamp 
         FROM blocked_attempts 
         WHERE timestamp >= ?
         ORDER BY timestamp DESC 
         LIMIT ?`,
        [startMillis, limit]
    );
    return results || [];
}

export async function getTodayBlockedCount(db: SQLiteDatabase): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startMillis = today.getTime();

    const result = await db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(id) as count FROM blocked_attempts WHERE timestamp >= ?`,
        [startMillis]
    );
    return result?.count || 0;
}

export async function getTodayBlockedAppsGrouped(db: SQLiteDatabase, limit: number = 5): Promise<DayBlockedApp[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const startMillis = today.getTime();

    const results = await db.getAllAsync<DayBlockedApp>(
        `SELECT package_name, COUNT(id) as count 
         FROM blocked_attempts 
         WHERE timestamp >= ?
         GROUP BY package_name 
         ORDER BY count DESC 
         LIMIT ?`,
        [startMillis, limit]
    );
    return results || [];
}

export async function getTodaySessionList(db: SQLiteDatabase): Promise<SessionHistoryItem[]> {
    const today = getTodayDateString();

    const result = await db.getAllAsync<SessionHistoryItem>(
        `SELECT id, start_time, duration_seconds, coins_earned,
        is_strict, session_date
        FROM sessions
        WHERE is_completed = 1 AND session_date = ?
        ORDER BY start_time DESC`,
        [today]
    );
    return result || [];
}

export async function getDayDetails(db: SQLiteDatabase, dateStr: string): Promise<DayDetailsResult> {
    const sessions = await db.getAllAsync<SessionHistoryItem>(
        `SELECT id, start_time, duration_seconds, coins_earned, is_strict, session_date
        FROM sessions
        WHERE session_date = ? AND is_completed = 1
        ORDER BY start_time ASC
        `,
        [dateStr]
    );

    const [year, month, day] = dateStr.split("-").map(Number);
    const startOfDay = new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
    const endOfDay = startOfDay + 86400000 - 1;

    const blockedApps = await db.getAllAsync<DayBlockedApp>(
        `SELECT package_name, COUNT(id) as count 
        FROM blocked_attempts
        WHERE timestamp >= ? AND timestamp <= ?
        GROUP BY package_name
        ORDER BY count DESC
        LIMIT 4`,
        [startOfDay, endOfDay]
    );

    return {
        sessions: sessions || [],
        blockedApps: blockedApps || [],
    }
}

export async function getStreakDetails(db: SQLiteDatabase): Promise<StreakDetailsResult> {
    const stats = await getUserStats(db);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const toStr = (d: Date) =>
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    const todayStr = toStr(today);
    const start = new Date(today);
    start.setDate(today.getDate() - 6);

    const rows = await db.getAllAsync<{ session_date: string }>(
        `SELECT DISTINCT session_date
         FROM sessions
         WHERE is_completed = 1 AND session_date BETWEEN ? AND ?`,
        [toStr(start), todayStr]
    );
    const completedSet = new Set(rows.map((r) => r.session_date));

    const dayLetters = ["S", "M", "T", "W", "T", "F", "S"];
    const dayKeys: Last7DayItem["dayKey"][] = ["su", "mo", "tu", "we", "th", "fr", "sa"];
    const last7Days: Last7DayItem[] = [];

    for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const dateStr = toStr(d);
        const dayIndex = d.getDay();

        last7Days.push({
            dateStr,
            dayLabel: dayLetters[dayIndex],
            dayKey: dayKeys[dayIndex],
            completed: completedSet.has(dateStr),
            isToday: dateStr === todayStr,
        });
    }

    return {
        currentStreak: stats.current_streak,
        longestStreak: stats.longest_streak,
        isCompletedToday: stats.last_active_date === todayStr,
        streakShields: stats.streak_shields ?? 0,
        restorableStreak: (stats.restorable_until ?? 0) >= Date.now() ? (stats.restorable_streak ?? 0) : 0,
        restorableUntil: stats.restorable_until ?? 0,
        last7Days,
    };
}

export interface DailyAnalytics {
    dayOfWeek: string;
    focusSeconds: number;
    blockedCount: number;
    dateStr: string;
}

export interface WeeklyAnalyticsResult {
    weeklyData: DailyAnalytics[];
    totalWeeklyFocusSeconds: number;
    totalBlockedThisWeek: number;
    mostBlockedThisWeek: DayBlockedApp[];
}

export async function getWeeklyAnalytics(
    db: SQLiteDatabase,
    weekOffset: number = 0,
    locale: string = "en-US"
): Promise<WeeklyAnalyticsResult> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const startDate = new Date(today);
    startDate.setDate(startDate.getDate() - 6 + (weekOffset * 7));

    const endDate = new Date(today);
    endDate.setDate(endDate.getDate() + (weekOffset * 7));

    const formatDate = (d: Date) => {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    };

    const startDateStr = formatDate(startDate);
    const endDateStr = formatDate(endDate);
    const startMillis = startDate.getTime();
    const endMillis = endDate.getTime() + 86400000 - 1;

    const [sessionRows, blockedRows, topBlockedApps] = await Promise.all([
        db.getAllAsync<{ session_date: string; total_seconds: number }>(
            `SELECT session_date, SUM(duration_seconds) as total_seconds
             FROM sessions
             WHERE session_date BETWEEN ? AND ? AND is_completed = 1
             GROUP BY session_date`,
            [startDateStr, endDateStr]
        ),
        db.getAllAsync<{ dateStr: string; count: number }>(
            `SELECT date(timestamp / 1000, 'unixepoch', 'localtime') as dateStr, COUNT(id) as count
             FROM blocked_attempts
             WHERE timestamp BETWEEN ? AND ?
             GROUP BY dateStr`,
            [startMillis, endMillis]
        ),
        db.getAllAsync<DayBlockedApp>(
            `SELECT package_name, COUNT(id) as count
             FROM blocked_attempts
             WHERE timestamp BETWEEN ? AND ?
             GROUP BY package_name
             ORDER BY count DESC
             LIMIT 4`,
            [startMillis, endMillis]
        ),
    ]);

    const focusMap = new Map<string, number>();
    sessionRows.forEach(r => focusMap.set(r.session_date, r.total_seconds || 0));

    const blockedMap = new Map<string, number>();
    blockedRows.forEach(r => blockedMap.set(r.dateStr, r.count || 0));

    const weeklyData: DailyAnalytics[] = [];
    let totalWeeklyFocusSeconds = 0;
    let totalBlockedThisWeek = 0;

    for (let i = 0; i < 7; i++) {
        const d = new Date(startDate);
        d.setDate(d.getDate() + i);
        const dateStr = formatDate(d);
        const dayOfWeek = d.toLocaleDateString(locale, { weekday: "short" });

        const focusSeconds = focusMap.get(dateStr) || 0;
        const blockedCount = blockedMap.get(dateStr) || 0;

        totalWeeklyFocusSeconds += focusSeconds;
        totalBlockedThisWeek += blockedCount;

        weeklyData.push({
            dayOfWeek,
            dateStr,
            focusSeconds,
            blockedCount,
        });
    }

    return {
        weeklyData,
        totalWeeklyFocusSeconds,
        totalBlockedThisWeek,
        mostBlockedThisWeek: topBlockedApps || [],
    };
}

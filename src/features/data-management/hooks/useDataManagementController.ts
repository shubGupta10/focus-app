import { useSQLiteContext } from "expo-sqlite";
import { useState } from "react";
import { Alert } from "react-native";
import { Directory, File } from "expo-file-system"
import i18n from "@/i18n";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import { useAppStore } from "@/store/useAppStore";
import { notifyNotificationChange } from "@/hooks/useNotifications";
import { getTodayDateString } from "@/utils/timeUtils";
import { Routine } from "@/types/routine";
import { calculateNextTrigger, getRoutineDurationMinutes } from "@/utils/routineScheduler";
import { getAnalyticsEnabled, setAnalyticsEnabled } from "@/utils/analytics";

export function useDataManagementController() {
    const db = useSQLiteContext();
    const { dateLocale, reloadLanguage } = useLanguage();
    const { reloadTheme } = useTheme();
    const [isExporting, setIsExporting] = useState(false);
    const [isRestoring, setIsRestoring] = useState(false);

    const handleCreateBackup = async () => {
        if (isExporting) return;
        setIsExporting(true);

        try {
            let routines: unknown[] = [];
            let selectedApps: unknown[] = [];
            let sessions: unknown[] = [];
            let userStats: unknown[] = [];
            let shopPurchases: unknown[] = [];
            let settings: unknown[] = [];
            let streakClaims: unknown[] = [];
            let blockedAttempts: unknown[] = [];
            let notifications: unknown[] = [];

            await db.withTransactionAsync(async () => {
                routines = await db.getAllAsync("SELECT * FROM routines");
                selectedApps = await db.getAllAsync("SELECT * FROM selected_apps");
                sessions = await db.getAllAsync("SELECT * FROM sessions");
                userStats = await db.getAllAsync("SELECT * FROM user_stats WHERE id = 1");
                shopPurchases = await db.getAllAsync("SELECT * FROM shop_purchases");
                settings = await db.getAllAsync("SELECT * FROM settings");
                streakClaims = await db.getAllAsync("SELECT * FROM streak_claims");
                blockedAttempts = await db.getAllAsync("SELECT * FROM blocked_attempts");
                notifications = await db.getAllAsync("SELECT * FROM notifications");
            });

            const tileSettings = {
                tileDurationMinutes: FocusBlocker.getTileDurationMinutes?.() ?? 0,
                tileStrictMode: Boolean(FocusBlocker.getTileStrictMode?.()),
            };

            const analyticsEnabled = await getAnalyticsEnabled();

            const backupData = {
                app: "lockout",
                schemaVersion: 2,
                exportedAt: new Date().toISOString(),
                data: {
                    routines,
                    selectedApps,
                    sessions,
                    userStats: userStats[0] || null,
                    shopPurchases,
                    settings,
                    streakClaims,
                    blockedAttempts,
                    notifications,
                    tileSettings,
                    analyticsEnabled,
                },
            };

            const jsonString = JSON.stringify(backupData, null, 2);

            const dateStr = getTodayDateString();
            const fileName = `lockout_backup_${dateStr}.json`;

            let targetDirectory: Directory;
            try {
                targetDirectory = await Directory.pickDirectoryAsync();
            } catch {
                return;
            }

            const backupFile = targetDirectory.createFile(fileName, "application/json");
            await backupFile.write(jsonString);

            Alert.alert(
                i18n.t("settings.dataManagement.alerts.backupSavedTitle"),
                i18n.t("settings.dataManagement.alerts.backupSavedBody", {
                    fileName,
                    folder: targetDirectory.name || i18n.t("settings.dataManagement.alerts.selectedFolderFallback"),
                })
            )
        } catch (error: any) {
            console.error("Backup failed:", error);
            Alert.alert(
                i18n.t("settings.dataManagement.alerts.backupFailedTitle"),
                error.message || i18n.t("settings.dataManagement.alerts.backupFailedFallback")
            );
        } finally {
            setIsExporting(false);
        }
    };

    const handlePerformRestore = async (backupData: any) => {
        setIsRestoring(true);

        try {
            const existingRoutineRows = await db.getAllAsync<{ id: number }>("SELECT id FROM routines");
            await db.withTransactionAsync(async () => {
                await db.execAsync(`
                    DELETE FROM routines;
                    DELETE FROM selected_apps;
                    DELETE FROM sessions;
                    DELETE FROM shop_purchases;
                    DELETE FROM settings;
                `);

                if (Array.isArray(backupData.routines)) {
                    for (const r of backupData.routines) {
                        await db.runAsync(
                            "INSERT INTO routines (name, start_time, end_time, days_of_week, is_enabled, is_strict, blocked_apps, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                            [
                                r.name,
                                r.start_time,
                                r.end_time,
                                r.days_of_week,
                                r.is_enabled ?? 1,
                                r.is_strict ?? 0,
                                r.blocked_apps ?? "",
                                r.created_at || new Date().toISOString(),
                            ]
                        );
                    }
                }

                const appsList = backupData.selectedApps || backupData.selected_apps;
                if (Array.isArray(appsList)) {
                    for (const app of appsList) {
                        const pkg = typeof app === "string" ? app : app.package_name;
                        if (pkg) {
                            await db.runAsync(
                                "INSERT OR IGNORE INTO selected_apps (package_name) VALUES (?)",
                                [pkg]
                            );
                        }
                    }
                }

                if (Array.isArray(backupData.sessions)) {
                    for (const s of backupData.sessions) {
                        await db.runAsync(
                            "INSERT INTO sessions (start_time, end_time, duration_seconds, is_completed, coins_earned, is_strict, session_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                            [
                                s.start_time,
                                s.end_time,
                                s.duration_seconds,
                                s.is_completed ?? 1,
                                s.coins_earned ?? 0,
                                s.is_strict ?? 0,
                                s.session_date,
                                s.created_at || new Date().toISOString(),
                            ]
                        );
                    }
                }

                const streakClaimsList = backupData.streakClaims ?? backupData.streak_claims;
                const hasStreakClaims = Array.isArray(streakClaimsList);

                if (backupData.userStats) {
                    const needsExistingStats =
                        !hasStreakClaims ||
                        backupData.userStats.streak_shields == null ||
                        backupData.userStats.restorable_streak == null ||
                        backupData.userStats.restorable_until == null;
                    const existingStats = needsExistingStats
                        ? await db.getFirstAsync<{
                            streak_shields: number;
                            restorable_streak: number;
                            restorable_until: number;
                        }>(
                            "SELECT streak_shields, restorable_streak, restorable_until FROM user_stats WHERE id = 1"
                        )
                        : null;

                    await db.runAsync(
                        `INSERT INTO user_stats (id, total_coins, current_streak, longest_streak, last_active_date, total_focus_seconds, streak_shields, restorable_streak, restorable_until)
                         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
                         ON CONFLICT(id) DO UPDATE SET
                             total_coins = excluded.total_coins,
                             current_streak = excluded.current_streak,
                             longest_streak = excluded.longest_streak,
                             last_active_date = excluded.last_active_date,
                             total_focus_seconds = excluded.total_focus_seconds,
                             streak_shields = excluded.streak_shields,
                             restorable_streak = excluded.restorable_streak,
                             restorable_until = excluded.restorable_until`,
                        [
                            backupData.userStats.total_coins ?? 0,
                            backupData.userStats.current_streak ?? 0,
                            backupData.userStats.longest_streak ?? 0,
                            backupData.userStats.last_active_date ?? null,
                            backupData.userStats.total_focus_seconds ?? 0,
                            hasStreakClaims
                                ? backupData.userStats.streak_shields ?? existingStats?.streak_shields ?? 0
                                : existingStats?.streak_shields ?? 0,
                            backupData.userStats.restorable_streak ?? existingStats?.restorable_streak ?? 0,
                            backupData.userStats.restorable_until ?? existingStats?.restorable_until ?? 0,
                        ]
                    );
                } else {
                    await db.runAsync(
                        `INSERT INTO user_stats (
                             id, total_coins, current_streak, longest_streak, last_active_date,
                             total_focus_seconds, streak_shields, restorable_streak, restorable_until
                         )
                         VALUES (1, 0, 0, 0, NULL, 0, 0, 0, 0)
                         ON CONFLICT(id) DO UPDATE SET
                             total_coins = 0,
                             current_streak = 0,
                             longest_streak = 0,
                             last_active_date = NULL,
                             total_focus_seconds = 0,
                             streak_shields = 0,
                             restorable_streak = 0,
                             restorable_until = 0`
                    );
                }

                if (Array.isArray(backupData.shopPurchases)) {
                    for (const p of backupData.shopPurchases) {
                        await db.runAsync(
                            "INSERT OR IGNORE INTO shop_purchases (item_id, purchased_at) VALUES (?, ?)",
                            [p.item_id, p.purchased_at]
                        );
                    }
                }

                if (Array.isArray(backupData.settings)) {
                    for (const st of backupData.settings) {
                        await db.runAsync(
                            "INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)",
                            [st.key, String(st.value)]
                        );
                    }
                }

                if (Array.isArray(streakClaimsList)) {
                    await db.execAsync("DELETE FROM streak_claims;");
                    for (const claim of streakClaimsList) {
                        if (claim?.milestone_id) {
                            await db.runAsync(
                                "INSERT OR IGNORE INTO streak_claims (milestone_id, claimed_at) VALUES (?, ?)",
                                [claim.milestone_id, claim.claimed_at ?? Date.now()]
                            );
                        }
                    }
                }

                const blockedList = backupData.blockedAttempts ?? backupData.blocked_attempts;
                if (Array.isArray(blockedList)) {
                    await db.execAsync("DELETE FROM blocked_attempts;");
                    for (const b of blockedList) {
                        if (b?.package_name && typeof b.timestamp === "number") {
                            await db.runAsync(
                                "INSERT INTO blocked_attempts (package_name, timestamp) VALUES (?, ?)",
                                [b.package_name, b.timestamp]
                            );
                        }
                    }
                }

                if (Array.isArray(backupData.notifications)) {
                    await db.execAsync("DELETE FROM notifications;");
                    for (const n of backupData.notifications) {
                        if (n?.id) {
                            const safeActionUrl =
                                typeof n.action_url === "string" &&
                                    n.action_url.startsWith("/") &&
                                    !n.action_url.startsWith("//")
                                    ? n.action_url
                                    : null;

                            await db.runAsync(
                                `INSERT OR REPLACE INTO notifications
                                 (id, type, title, description, timestamp, is_read, action_label, action_url)
                                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                                [
                                    n.id,
                                    n.type ?? "session",
                                    n.title ?? "",
                                    n.description ?? "",
                                    n.timestamp ?? Date.now(),
                                    n.is_read ?? 0,
                                    n.action_label ?? null,
                                    safeActionUrl,
                                ]
                            );
                        }
                    }
                }
            });


            const restoredAppsRows = await db.getAllAsync<{ package_name: string }>(
                "SELECT package_name FROM selected_apps"
            );
            const restoredApps = restoredAppsRows.map((row) => row.package_name);
            useAppStore.getState().setEngineState({ selectedApps: restoredApps });
            FocusBlocker.updateGlobalBlocklist?.(restoredApps);

            for (const oldRow of existingRoutineRows) {
                FocusBlocker.cancelRoutineAlarm?.(oldRow.id);
            }

            let failedRoutineCount = 0;
            let scheduledRoutineCount = 0;
            const restoredRoutines = await db.getAllAsync<Routine>("SELECT * FROM routines");
            for (const r of restoredRoutines) {
                if (!r.is_enabled) continue;

                if (!r.start_time || !r.end_time || !r.days_of_week) {
                    failedRoutineCount++;
                    continue;
                }

                const trigger = calculateNextTrigger(r);
                if (!trigger) {
                    failedRoutineCount++;
                    continue;
                }

                const durationMinutes = getRoutineDurationMinutes(r.start_time, r.end_time);
                if (!Number.isFinite(durationMinutes) || durationMinutes <= 0 || durationMinutes >= 24 * 60) {
                    failedRoutineCount++;
                    continue;
                }

                const apps = (r.blocked_apps ?? "").split(",").map((p) => p.trim()).filter(Boolean);

                try {
                    const scheduled = FocusBlocker.scheduleRoutineAlarm?.(
                        r.id,
                        trigger,
                        durationMinutes * 60 * 1000,
                        Boolean(r.is_strict),
                        apps,
                        r.days_of_week,
                        r.start_time,
                        r.end_time
                    );
                    if (scheduled === false) {
                        failedRoutineCount++;
                    } else {
                        scheduledRoutineCount++;
                    }
                } catch (error) {
                    console.error(`Failed to schedule restored routine alarm for id=${r.id}:`, error);
                    failedRoutineCount++;
                }
            }

            const defaultTimerRow = await db.getFirstAsync<{ value: string }>(
                "SELECT value FROM settings WHERE key = 'default_timer'"
            );
            const parsedDefault = defaultTimerRow ? parseInt(defaultTimerRow.value, 10) : 25;
            const resolvedDefault =
                Number.isFinite(parsedDefault) && (parsedDefault > 0 || parsedDefault === -1)
                    ? parsedDefault
                    : 25;
            useAppStore.getState().setDefaultDurationMinutes(resolvedDefault);
            FocusBlocker.setDefaultTimerMinutes?.(resolvedDefault);

            const hapticsRow = await db.getFirstAsync<{ value: string }>(
                "SELECT value FROM settings WHERE key = 'haptics_enabled'"
            );
            useAppStore.getState().setHapticsEnabled(hapticsRow?.value !== "false");

            const reminderRow = await db.getFirstAsync<{ value: string }>(
                "SELECT value FROM settings WHERE key = 'streak_reminder_enabled'"
            );
            FocusBlocker.setStreakReminderEnabled?.(reminderRow?.value !== "false", 20, 0);

            if (backupData.tileSettings && typeof backupData.tileSettings === "object") {
                const { tileDurationMinutes, tileStrictMode } = backupData.tileSettings;
                const validPreset =
                    typeof tileDurationMinutes === "number" &&
                        Number.isFinite(tileDurationMinutes) &&
                        (tileDurationMinutes === 0 || tileDurationMinutes === -1 || tileDurationMinutes > 0)
                        ? tileDurationMinutes
                        : 0;
                const validStrict = validPreset === -1 ? false : Boolean(tileStrictMode);
                FocusBlocker.setTileDurationMinutes?.(validPreset);
                FocusBlocker.setTileStrictMode?.(validStrict);
            }

            if (typeof backupData.analyticsEnabled === "boolean") {
                const currentAnalyticsEnabled = await getAnalyticsEnabled();
                if (!backupData.analyticsEnabled && currentAnalyticsEnabled) {
                    await setAnalyticsEnabled(false);
                }
            }

            await Promise.all([
                useAppStore.getState().refreshStats(db),
                reloadLanguage(),
                reloadTheme(),
            ]);
            notifyNotificationChange();

            const alertNotes: string[] = [];
            if (failedRoutineCount > 0) {
                alertNotes.push(
                    i18n.t("settings.dataManagement.alerts.restoreRoutineAlarmWarning", {
                        count: failedRoutineCount,
                    })
                );
            }
            if (scheduledRoutineCount > 0 && FocusBlocker.hasExactAlarmPermission?.() === false) {
                alertNotes.push(
                    i18n.t("settings.dataManagement.alerts.restoreExactAlarmWarning")
                );
            }

            const successBody = i18n.t("settings.dataManagement.alerts.restoreSuccessBody");
            const alertBody =
                alertNotes.length > 0 ? `${successBody}\n\n${alertNotes.join("\n\n")}` : successBody;

            Alert.alert(
                i18n.t("settings.dataManagement.alerts.restoreSuccessTitle"),
                alertBody
            );
        } catch (error: any) {
            console.error("Restore failed:", error);
            Alert.alert(
                i18n.t("settings.dataManagement.alerts.restoreFailedTitle"),
                error.message || i18n.t("settings.dataManagement.alerts.restoreFailedFallback")
            );
        } finally {
            setIsRestoring(false);
        }
    };

    const handleRestoreBackup = async () => {
        if (isRestoring || isExporting) return;

        try {
            const fileResult = await File.pickFileAsync({
                mimeTypes: ["application/json", "text/*", "*/*"],
            });

            if (fileResult.canceled || !fileResult.result) {
                return;
            }

            const file = fileResult.result;
            const content = await file.text();

            let parsed: any;
            try {
                parsed = JSON.parse(content);
            } catch {
                Alert.alert(
                    i18n.t("settings.dataManagement.alerts.invalidFileTitle"),
                    i18n.t("settings.dataManagement.alerts.invalidFileBody")
                );
                return;
            }

            if (!parsed || parsed.app !== "lockout" || !parsed.data) {
                Alert.alert(
                    i18n.t("settings.dataManagement.alerts.invalidBackupTitle"),
                    i18n.t("settings.dataManagement.alerts.invalidBackupBody")
                );
                return;
            }

            const formattedDate = parsed.exportedAt
                ? new Date(parsed.exportedAt).toLocaleDateString(dateLocale)
                : i18n.t("settings.dataManagement.alerts.unknownDate");

            Alert.alert(
                i18n.t("settings.dataManagement.alerts.confirmRestoreTitle"),
                i18n.t("settings.dataManagement.alerts.confirmRestoreBody", { date: formattedDate }),
                [
                    { text: i18n.t("common.actions.cancel"), style: "cancel" },
                    {
                        text: i18n.t("common.actions.restore"),
                        style: "destructive",
                        onPress: () => handlePerformRestore(parsed.data),
                    },
                ]
            );
        } catch (error: any) {
            console.error("Error reading backup file:", error);
            Alert.alert(
                i18n.t("common.alerts.error"),
                error.message || i18n.t("settings.dataManagement.alerts.readErrorFallback")
            );
        }
    };

    return {
        isExporting,
        isRestoring,
        handleCreateBackup,
        handleRestoreBackup,
    };
}


import { Material3Switch } from "@/components/Material3Switch";
import { usePermissions } from "@/hooks/usePermissions";
import { useSettings } from "@/hooks/useSettings";
import { useAppStore } from "@/store/useAppStore";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useState } from "react";
import { AppState, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function SettingNotificationCard() {
    const { t } = useTranslation();
    const { getSetting, setSetting } = useSettings();
    const { hasNotification, requestNotification } = usePermissions();
    const [hapticsEnabled, setHapticsEnabled] = useState(true);
    const [streakReminderEnabled, setStreakReminderEnabled] = useState(true);

    const checkSilenceSetting = useCallback(async () => {
        const val = await getSetting("silence_notifications_enabled");
        const hasPermission = FocusBlocker.hasNotificationListenerPermission();

        if (hasPermission && val === "true") {
            FocusBlocker.setSilenceNotifications(true);
        } else if (val === "true" && !hasPermission) {
            await setSetting("silence_notifications_enabled", "false");
            FocusBlocker.setSilenceNotifications(false);
        }
    }, [getSetting, setSetting]);

    useEffect(() => {
        getSetting("haptics_enabled").then(val => {
            const enabled = val !== "false";
            setHapticsEnabled(enabled);
            useAppStore.getState().setHapticsEnabled(enabled);
        });
        getSetting("streak_reminder_enabled").then(val => {
            const enabled = val !== "false";
            setStreakReminderEnabled(enabled);
            FocusBlocker.setStreakReminderEnabled?.(enabled, 20, 0);
        });
        checkSilenceSetting();

        const sub = AppState.addEventListener("change", (state) => {
            if (state === "active") {
                checkSilenceSetting();
            }
        });
        return () => sub.remove();
    }, [checkSilenceSetting, getSetting]);

    const handleHapticsToggle = (val: boolean) => {
        setHapticsEnabled(val);
        setSetting("haptics_enabled", val.toString());
        useAppStore.getState().setHapticsEnabled(val);
        if (val) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
    };

    const handleStreakReminderToggle = async (val: boolean) => {
        if (val && !hasNotification) {
            const granted = await requestNotification();
            if (!granted) {
                setStreakReminderEnabled(false);
                await setSetting("streak_reminder_enabled", "false");
                FocusBlocker.setStreakReminderEnabled?.(false, 20, 0);
                return;
            }
        }
        setStreakReminderEnabled(val);
        await setSetting("streak_reminder_enabled", val.toString());
        FocusBlocker.setStreakReminderEnabled?.(val, 20, 0);
        if (val && useAppStore.getState().hapticsEnabled) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
    };

    return (
        <View className="px-6 mb-6">
            <Text className="text-accent font-bold text-sm tracking-widest uppercase mb-3 ml-2">
                {t("settings.notifications.section")}
            </Text>

            <View
                className="bg-surfaceElevated border border-border rounded-3xl overflow-hidden"
                style={{
                    elevation: 2,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.06,
                    shadowRadius: 10,
                }}
            >
                <Pressable
                    onPress={() => handleHapticsToggle(!hapticsEnabled)}
                    className="flex-row items-center justify-between p-5 active:opacity-80"
                    accessibilityRole="switch"
                    accessibilityState={{ checked: hapticsEnabled }}
                    accessibilityLabel={t("settings.notifications.hapticsA11y")}
                >
                    <View className="flex-1 pr-4">
                        <Text className="text-text font-bold text-[16px] mb-1">
                            {t("settings.notifications.hapticsTitle")}
                        </Text>
                        <Text className="text-textSecondary text-sm leading-5">
                            {t("settings.notifications.hapticsDescription")}
                        </Text>
                    </View>
                    <View pointerEvents="none">
                        <Material3Switch
                            value={hapticsEnabled}
                            onValueChange={handleHapticsToggle}
                        />
                    </View>
                </Pressable>

                <View className="h-[1px] bg-border/40 mx-5" />

                <Pressable
                    onPress={() => void handleStreakReminderToggle(!streakReminderEnabled)}
                    className="flex-row items-center justify-between p-5 active:opacity-80"
                    accessibilityRole="switch"
                    accessibilityState={{ checked: streakReminderEnabled }}
                    accessibilityLabel={t("settings.notifications.streakReminderA11y", {
                        defaultValue: "Streak Reminder",
                    })}
                >
                    <View className="flex-1 pr-4">
                        <Text className="text-text font-bold text-[16px] mb-1">
                            {t("settings.notifications.streakReminderTitle", {
                                defaultValue: "Streak Reminder",
                            })}
                        </Text>
                        <Text className="text-textSecondary text-sm leading-5">
                            {t("settings.notifications.streakReminderDescription", {
                                defaultValue: "Sends one evening reminder at 8:00 PM if your active streak is at risk today.",
                            })}
                        </Text>
                    </View>
                    <View pointerEvents="none">
                        <Material3Switch
                            value={streakReminderEnabled}
                            onValueChange={(val) => void handleStreakReminderToggle(val)}
                        />
                    </View>
                </Pressable>

                {/* Temporarily disabled until Google Play Protect whitelist clears
                <View className="h-[1px] bg-border/40 mx-5" />

                <Pressable
                    onPress={() => handleSilenceToggle(!silenceNotifications)}
                    className="flex-row items-center justify-between p-5 active:opacity-80"
                    accessibilityRole="switch"
                    accessibilityState={{ checked: silenceNotifications }}
                    accessibilityLabel={t("settings.notifications.silenceA11y")}
                >
                    <View className="flex-1 pr-4">
                        <Text className="text-text font-bold text-[16px] mb-1">
                            {t("settings.notifications.silenceTitle")}
                        </Text>
                        <Text className="text-textSecondary text-sm leading-5">
                            {t("settings.notifications.silenceDescription")}
                        </Text>
                    </View>
                    <View pointerEvents="none">
                        <Material3Switch
                            value={silenceNotifications}
                            onValueChange={handleSilenceToggle}
                        />
                    </View>
                </Pressable>
                */}
            </View>
        </View>
    );
}

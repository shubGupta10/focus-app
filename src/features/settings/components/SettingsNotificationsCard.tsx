import { Material3Switch } from "@/components/Material3Switch";
import { useSettings } from "@/hooks/useSettings";
import { useAppStore } from "@/store/useAppStore";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { Alert, AppState, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function SettingNotificationCard() {
    const { t } = useTranslation();
    const { getSetting, setSetting } = useSettings();
    const [hapticsEnabled, setHapticsEnabled] = useState(true);
    const [silenceNotifications, setSilenceNotifications] = useState(false);
    const waitingForPermission = useRef(false);

    const checkSilenceSetting = async () => {
        const val = await getSetting("silence_notifications_enabled");
        const hasPermission = FocusBlocker.hasNotificationListenerPermission();

        if (hasPermission && (val === "true" || waitingForPermission.current)) {
            waitingForPermission.current = false;
            setSilenceNotifications(true);
            await setSetting("silence_notifications_enabled", "true");
            FocusBlocker.setSilenceNotifications(true);
        } else {
            waitingForPermission.current = false;
            setSilenceNotifications(false);
            if (val === "true" && !hasPermission) {
                await setSetting("silence_notifications_enabled", "false");
                FocusBlocker.setSilenceNotifications(false);
            }
        }
    };

    useEffect(() => {
        getSetting("haptics_enabled").then(val => {
            const enabled = val !== "false";
            setHapticsEnabled(enabled);
            useAppStore.getState().setHapticsEnabled(enabled);
        });
        checkSilenceSetting();

        const sub = AppState.addEventListener("change", (state) => {
            if (state === "active") {
                checkSilenceSetting();
            }
        });
        return () => sub.remove();
    }, [getSetting]);

    const handleHapticsToggle = (val: boolean) => {
        setHapticsEnabled(val);
        setSetting("haptics_enabled", val.toString());
        useAppStore.getState().setHapticsEnabled(val);
        if (val) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
        }
    };

    const handleSilenceToggle = async (val: boolean) => {
        if (val) {
            const hasPerm = FocusBlocker.hasNotificationListenerPermission();
            if (hasPerm) {
                setSilenceNotifications(true);
                await setSetting("silence_notifications_enabled", "true");
                FocusBlocker.setSilenceNotifications(true);
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => { });
            } else {
                Alert.alert(
                    t("settings.notifications.accessRequiredTitle"),
                    t("settings.notifications.accessRequiredBody"),
                    [
                        { text: t("common.actions.cancel"), style: "cancel" },
                        {
                            text: t("common.actions.openSettings"),
                            onPress: () => {
                                waitingForPermission.current = true;
                                FocusBlocker.requestNotificationListenerPermission();
                            }
                        }
                    ]
                );
            }
        } else {
            setSilenceNotifications(false);
            await setSetting("silence_notifications_enabled", "false");
            FocusBlocker.setSilenceNotifications(false);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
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

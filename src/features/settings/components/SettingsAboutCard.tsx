import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";
import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Material3Switch } from "@/components/Material3Switch";
import { useTheme } from "@/contexts/ThemeContext";
import { getAnalyticsEnabled, setAnalyticsEnabled } from "@/utils/analytics";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

export function SettingsAboutCard() {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const [analyticsAllowed, setAnalyticsAllowed] = useState(true);

    useFocusEffect(
        useCallback(() => {
            let cancelled = false;
            const frameId = requestAnimationFrame(() => {
                getAnalyticsEnabled().then((enabled) => {
                    if (!cancelled) {
                        setAnalyticsAllowed(enabled);
                    }
                });
            });
            return () => {
                cancelled = true;
                cancelAnimationFrame(frameId);
            };
        }, [])
    );

    const handleToggleAnalytics = (val: boolean) => {
        setAnalyticsAllowed(val);
        setAnalyticsEnabled(val);
    };

    const aboutRows = [
        {
            icon: "cloud-download-outline" as const,
            label: t("settings.about.appUpdates"),
            onPress: () => router.push("/updates"),
        },
        {
            icon: "chatbubble-ellipses-outline" as const,
            label: t("settings.about.sendFeedback"),
            onPress: () => router.push("/feedback"),
        },
        {
            icon: "logo-discord" as const,
            label: t("settings.about.discord"),
            onPress: () => Linking.openURL("https://discord.gg/x7CvmA2qX"),
        },
        {
            icon: "logo-x" as const,
            label: t("settings.about.followX"),
            onPress: () => Linking.openURL("https://x.com/buildwithshub"),
        },
        {
            icon: "mail-outline" as const,
            label: t("settings.about.contactSupport"),
            onPress: () => Linking.openURL("https://shubgupta.vercel.app"),
        },
        {
            icon: "shield-checkmark-outline" as const,
            label: t("settings.about.privacyPolicy"),
            onPress: () => Linking.openURL("https://lockout-website.vercel.app/privacy"),
        },
        {
            icon: "eye-outline" as const,
            label: t("settings.about.transparency"),
            onPress: () => Linking.openURL("https://lockout-website.vercel.app/transparency"),
        },
        {
            icon: "globe-outline" as const,
            label: t("settings.about.website"),
            onPress: () => Linking.openURL("https://lockout-website.vercel.app/"),
        },
    ];

    return (
        <View className="px-6 mb-10">
            <Text className="text-accent font-bold text-sm tracking-widest uppercase mb-3 ml-2">
                {t("settings.about.section")}
            </Text>

            <View
                className="bg-surfaceElevated border border-border rounded-3xl overflow-hidden py-2"
                style={{
                    elevation: 2,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.06,
                    shadowRadius: 10,
                }}
            >
                {aboutRows.map((row) => (
                    <Pressable
                        key={row.label}
                        onPress={row.onPress}
                        className="flex-row items-center justify-between px-5 py-4 active:bg-surface"
                        accessibilityRole="button"
                        accessibilityLabel={row.label}
                    >
                        <View className="flex-row items-center flex-1 mr-3">
                            <View className="w-7 items-center justify-center mr-4">
                                <Ionicons name={row.icon} size={22} color={colors.textSecondary} />
                            </View>
                            <Text className="text-text font-bold text-[16px]">
                                {row.label}
                            </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </Pressable>
                ))}

                <View className="flex-row items-center justify-between px-5 py-4">
                    <View className="flex-row items-center flex-1 mr-3">
                        <View className="w-7 items-center justify-center mr-4">
                            <Ionicons name="analytics-outline" size={22} color={colors.textSecondary} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-text font-bold text-[16px]">
                                {t("settings.about.analyticsTitle")}
                            </Text>
                            <Text className="text-textSecondary text-xs leading-4 mt-0.5">
                                {t("settings.about.analyticsDescription")}
                            </Text>
                        </View>
                    </View>
                    <Material3Switch
                        value={analyticsAllowed}
                        onValueChange={handleToggleAnalytics}
                    />
                </View>
            </View>

            <View className="items-center mt-6">
                <Text className="text-textMuted text-[11px] font-medium tracking-widest uppercase">
                    {t("settings.about.versionLabel", { version: Constants.expoConfig?.version ?? "1.0.0" })}
                </Text>
            </View>
        </View>
    );
}

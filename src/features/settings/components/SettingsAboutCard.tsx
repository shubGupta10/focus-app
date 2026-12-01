import Ionicons from "@expo/vector-icons/Ionicons";
import Constants from "expo-constants";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { Material3Switch } from "@/components/Material3Switch";
import { getAnalyticsEnabled, setAnalyticsEnabled } from "@/utils/analytics";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function SettingsAboutCard() {
    const { t } = useTranslation();
    const [analyticsAllowed, setAnalyticsAllowed] = useState(true);

    useEffect(() => {
        getAnalyticsEnabled().then(setAnalyticsAllowed);
    }, []);

    const handleToggleAnalytics = (val: boolean) => {
        setAnalyticsAllowed(val);
        setAnalyticsEnabled(val);
    };

    const handleContactSupport = () => {
        Linking.openURL("https://shubgupta.vercel.app");
    };

    const handleFeedback = () => {
        router.push("/feedback");
    };

    const handlePrivacyPolicy = () => {
        Linking.openURL("https://lockout-website.vercel.app/privacy");
    };

    const handleTransparency = () => {
        Linking.openURL("https://lockout-website.vercel.app/transparency");
    };

    const handleWebsite = () => {
        Linking.openURL("https://lockout-website.vercel.app/");
    };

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
                <Pressable
                    onPress={() => router.push("/updates")}
                    className="flex-row items-center justify-between px-5 py-4 active:bg-surface"
                >
                    <View className="flex-row items-center">
                        <View className="w-8 h-8 rounded-full bg-surface items-center justify-center mr-4">
                            <Ionicons name="cloud-download" size={16} color="#3b82f6" />
                        </View>
                        <Text className="text-text font-bold text-[16px]">
                            {t("settings.about.appUpdates")}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
                </Pressable>

                <Pressable
                    onPress={handleFeedback}
                    className="flex-row items-center justify-between px-5 py-4 active:bg-surface"
                >
                    <View className="flex-row items-center">
                        <View className="w-8 h-8 rounded-full bg-surface items-center justify-center mr-4">
                            <Ionicons name="chatbubble-ellipses" size={16} color="#f43f5e" />
                        </View>
                        <Text className="text-text font-bold text-[16px]">{t("settings.about.sendFeedback")}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
                </Pressable>

                <Pressable
                    onPress={handleContactSupport}
                    className="flex-row items-center justify-between px-5 py-4 active:bg-surface"
                >
                    <View className="flex-row items-center">
                        <View className="w-8 h-8 rounded-full bg-surface items-center justify-center mr-4">
                            <Ionicons name="mail" size={16} color="#3b82f6" />
                        </View>
                        <Text className="text-text font-bold text-[16px]">{t("settings.about.contactSupport")}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
                </Pressable>

                <Pressable
                    onPress={handlePrivacyPolicy}
                    className="flex-row items-center justify-between px-5 py-4 active:bg-surface"
                >
                    <View className="flex-row items-center">
                        <View className="w-8 h-8 rounded-full bg-surface items-center justify-center mr-4">
                            <Ionicons name="shield-checkmark" size={16} color="#10b981" />
                        </View>
                        <Text className="text-text font-bold text-[16px]">{t("settings.about.privacyPolicy")}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
                </Pressable>

                <Pressable
                    onPress={handleTransparency}
                    className="flex-row items-center justify-between px-5 py-4 active:bg-surface"
                >
                    <View className="flex-row items-center">
                        <View className="w-8 h-8 rounded-full bg-surface items-center justify-center mr-4">
                            <Ionicons name="eye" size={16} color="#f43f5e" />
                        </View>
                        <Text className="text-text font-bold text-[16px]">{t("settings.about.transparency")}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
                </Pressable>

                <Pressable
                    onPress={handleWebsite}
                    className="flex-row items-center justify-between px-5 py-4 active:bg-surface"
                >
                    <View className="flex-row items-center">
                        <View className="w-8 h-8 rounded-full bg-surface items-center justify-center mr-4">
                            <Ionicons name="globe" size={16} color="#8b5cf6" />
                        </View>
                        <Text className="text-text font-bold text-[16px]">{t("settings.about.website")}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#9ca3af" />
                </Pressable>

                <View className="flex-row items-center justify-between px-5 py-4">
                    <View className="flex-row items-center flex-1 mr-3">
                        <View className="w-8 h-8 rounded-full bg-surface items-center justify-center mr-4">
                            <Ionicons name="analytics" size={16} color="#10b981" />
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

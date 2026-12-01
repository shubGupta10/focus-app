import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { SettingsAboutCard } from "@/features/settings/components/SettingsAboutCard";
import { SettingNotificationCard } from "@/features/settings/components/SettingsNotificationsCard";
import { SettingsSessionCard } from "@/features/settings/components/SettingsSessionCard";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { SettingsAppearanceCard } from "../features/settings/components/SettingsAppearanceCard";
import { SettingsDangerZoneCard } from "../features/settings/components/SettingsDangerZoneCard";
import { SettingsNavigationCard } from "../features/settings/components/SettingsNavigationCard";
import { SettingsPermissionsCard } from "../features/settings/components/SettingsPermissionsCard";
import { useSettingsController } from "../features/settings/hooks/useSettingsController";
import { SettingsDataManagementCard } from "@/features/settings/components/SettingsDataManagementCard";
import { SettingsLanguageCard } from "@/features/settings/components/SettingsLanguageCard";
import { useTranslation } from "react-i18next";

export default function SettingsTab() {
    const { t } = useTranslation();
    const { activeStyle, colors } = useTheme();
    const { resetAllData } = useSettingsController();

    return (
        <SafeAreaView className="flex-1 bg-background" style={activeStyle}>
            <View className="flex-row items-center px-6 pt-5 pb-2">
                <AnimatedPressable
                    onPress={() => router.back()}
                    hapticMode="light"
                    scaleTo={0.88}
                    className="mr-4 w-10 h-10 rounded-full bg-surfaceElevated border border-border items-center justify-center shadow-sm"
                    style={{ elevation: 2 }}
                    accessibilityRole="button"
                    accessibilityLabel={t("settings.goBackHomeA11y")}
                >
                    <Ionicons name="chevron-back" size={20} color={colors.text} />
                </AnimatedPressable>
                <Text className="text-text text-3xl font-black tracking-tight leading-none">{t("settings.title")}</Text>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                <SettingsAppearanceCard />

                <SettingsLanguageCard />

                <SettingsSessionCard />
                <SettingNotificationCard />

                <SettingsPermissionsCard />

                <SettingsNavigationCard />

                <SettingsDataManagementCard />

                <SettingsDangerZoneCard resetAllData={resetAllData} />

                <SettingsAboutCard />
            </ScrollView>
        </SafeAreaView>
    );
}

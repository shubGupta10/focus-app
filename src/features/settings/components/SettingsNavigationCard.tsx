import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function SettingsNavigationCard() {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="px-6 mb-5">
            <Text className="text-accent font-bold text-[13px] mb-2.5 ml-2">
                {t("settings.guides.section")}
            </Text>

            <AnimatedPressable
                onPress={() => router.push("/onboarding")}
                hapticMode="light"
                scaleTo={0.98}
                className="bg-surfaceElevated rounded-3xl px-5 py-4 flex-row items-center justify-between"
                accessibilityRole="button"
                accessibilityLabel={t("settings.guides.onboardingTitle")}
            >
                <View className="flex-row items-center flex-1 pr-3">
                    <View className="w-7 items-center justify-center mr-4">
                        <Ionicons name="compass-outline" size={22} color={colors.textSecondary} />
                    </View>
                    <View className="flex-1">
                        <Text className="text-text font-bold text-[16px] mb-0.5">{t("settings.guides.onboardingTitle")}</Text>
                        <Text className="text-textSecondary text-sm leading-5" numberOfLines={2}>
                            {t("settings.guides.onboardingDescription")}
                        </Text>
                    </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </AnimatedPressable>
        </View>
    );
}

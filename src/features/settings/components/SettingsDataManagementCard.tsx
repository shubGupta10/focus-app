import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function SettingsDataManagementCard() {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="px-6 mb-5">
            <Text className="text-accent font-bold text-[13px] mb-2.5 ml-2">
                {t("settings.dataManagement.section")}
            </Text>

            <AnimatedPressable
                onPress={() => router.push("/data-management")}
                hapticMode="light"
                scaleTo={0.98}
                className="bg-surfaceElevated rounded-3xl flex-row items-center justify-between px-5 py-4"
                accessibilityRole="button"
                accessibilityLabel={t("settings.dataManagement.backupAndRestoreA11y")}
            >
                <View className="flex-row items-center flex-1 mr-3">
                    <View className="w-7 items-center justify-center mr-4">
                        <Ionicons
                            name="file-tray-full-outline"
                            size={22}
                            color={colors.textSecondary}
                        />
                    </View>
                    <Text className="text-text font-bold text-[16px]">
                        {t("settings.dataManagement.backupAndRestore")}
                    </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </AnimatedPressable>
        </View>
    );
}

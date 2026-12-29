import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { BackupRestoreCard } from "@/features/data-management/components/BackupRestoreCard";
import { useDataManagementController } from "@/features/data-management/hooks/useDataManagementController";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

export default function DataManagement() {
    const { t } = useTranslation();
    const { activeStyle, colors } = useTheme();
    const {
        isExporting,
        isRestoring,
        handleCreateBackup,
        handleRestoreBackup,
    } = useDataManagementController();

    return (
        <SafeAreaView className="flex-1 bg-background" style={activeStyle}>
            <View className="flex-row items-center px-6 pt-5 pb-3">
                <AnimatedPressable
                    onPress={() => router.back()}
                    hapticMode="light"
                    scaleTo={0.88}
                    hitSlop={4}
                    className="mr-4 w-11 h-11 rounded-full bg-surfaceElevated items-center justify-center"
                    accessibilityRole="button"
                    accessibilityLabel={t("common.actions.goBack")}
                >
                    <Ionicons name="chevron-back" size={20} color={colors.text} />
                </AnimatedPressable>
                <Text className="text-text text-2xl font-black tracking-tight flex-1" numberOfLines={1}>
                    {t("settings.dataManagement.pageTitle")}
                </Text>
            </View>

            <ScrollView className="flex-1" contentContainerStyle={{ padding: 24, paddingBottom: 40 }}>
                <Text className="text-textSecondary text-base leading-relaxed mb-6 font-medium">
                    {t("settings.dataManagement.pageDescription")}
                </Text>

                <BackupRestoreCard
                    isExporting={isExporting}
                    isRestoring={isRestoring}
                    onCreateBackup={handleCreateBackup}
                    onRestoreBackup={handleRestoreBackup}
                />
            </ScrollView>
        </SafeAreaView>
    );
}

import { useTheme } from "@/contexts/ThemeContext";
import { BackupRestoreCard } from "@/features/data-management/components/BackupRestoreCard";
import { useDataManagementController } from "@/features/data-management/hooks/useDataManagementController";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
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
                <Pressable
                    onPress={() => router.back()}
                    className="mr-4 w-10 h-10 rounded-full bg-surfaceElevated border border-border items-center justify-center active:opacity-70 shadow-sm"
                    style={{ elevation: 2 }}
                    accessibilityRole="button"
                    accessibilityLabel={t("common.actions.goBack")}
                >
                    <Ionicons name="chevron-back" size={20} color={colors.text} />
                </Pressable>
                <Text className="text-text text-3xl font-black tracking-tight">{t("settings.dataManagement.pageTitle")}</Text>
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

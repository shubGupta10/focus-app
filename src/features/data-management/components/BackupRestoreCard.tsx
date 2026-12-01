import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface BackupRestoreCardProps {
    isExporting: boolean;
    isRestoring: boolean;
    onCreateBackup: () => void;
    onRestoreBackup: () => void;
}

export function BackupRestoreCard({
    isExporting,
    isRestoring,
    onCreateBackup,
    onRestoreBackup,
}: BackupRestoreCardProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View
            className="bg-surfaceElevated rounded-3xl overflow-hidden border border-border mb-6 shadow-sm"
            style={{
                elevation: 2,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.06,
                shadowRadius: 10,
            }}
        >
            <Pressable
                onPress={onCreateBackup}
                disabled={isExporting}
                className="p-5 border-b border-border active:bg-surface"
                accessibilityRole="button"
                accessibilityLabel={t("settings.dataManagement.createTitle")}
            >
                <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center">
                        <Ionicons
                            name="cloud-upload"
                            size={20}
                            color="#3b82f6"
                            style={{ marginRight: 12 }}
                        />
                        <Text className="text-text font-bold text-base">
                            {isExporting ? t("settings.dataManagement.creatingTitle") : t("settings.dataManagement.createTitle")}
                        </Text>
                    </View>
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.textSecondary}
                    />
                </View>
                <Text className="text-textSecondary text-sm ml-8">
                    {t("settings.dataManagement.createDescription")}
                </Text>
            </Pressable>

            <Pressable
                onPress={onRestoreBackup}
                disabled={isRestoring}
                className="p-5 active:bg-surface"
                accessibilityRole="button"
                accessibilityLabel={t("settings.dataManagement.restoreTitle")}
            >
                <View className="flex-row items-center justify-between mb-2">
                    <View className="flex-row items-center">
                        <Ionicons
                            name="cloud-download"
                            size={20}
                            color="#10b981"
                            style={{ marginRight: 12 }}
                        />
                        <Text className="text-text font-bold text-base">
                            {isRestoring ? t("settings.dataManagement.restoringTitle") : t("settings.dataManagement.restoreTitle")}
                        </Text>
                    </View>
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.textSecondary}
                    />
                </View>
                <Text className="text-textSecondary text-sm ml-8">
                    {t("settings.dataManagement.restoreDescription")}
                </Text>
            </Pressable>
        </View>
    );
}


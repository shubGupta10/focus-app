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
        <View className="gap-[2px] mb-6">
            <Pressable
                onPress={onCreateBackup}
                disabled={isExporting}
                className="bg-surfaceElevated px-5 py-4 active:opacity-80"
                style={{
                    borderTopLeftRadius: 24,
                    borderTopRightRadius: 24,
                    borderBottomLeftRadius: 6,
                    borderBottomRightRadius: 6,
                }}
                accessibilityRole="button"
                accessibilityLabel={t("settings.dataManagement.createTitle")}
            >
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 mr-3">
                        <View className="w-7 items-center justify-center mr-4">
                            <Ionicons
                                name="cloud-upload-outline"
                                size={22}
                                color={colors.accent}
                            />
                        </View>
                        <View className="flex-1">
                            <Text className="text-text font-bold text-[16px] mb-0.5">
                                {isExporting ? t("settings.dataManagement.creatingTitle") : t("settings.dataManagement.createTitle")}
                            </Text>
                            <Text className="text-textSecondary text-sm leading-5">
                                {t("settings.dataManagement.createDescription")}
                            </Text>
                        </View>
                    </View>
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.textMuted}
                    />
                </View>
            </Pressable>

            <Pressable
                onPress={onRestoreBackup}
                disabled={isRestoring}
                className="bg-surfaceElevated px-5 py-4 active:opacity-80"
                style={{
                    borderTopLeftRadius: 6,
                    borderTopRightRadius: 6,
                    borderBottomLeftRadius: 24,
                    borderBottomRightRadius: 24,
                }}
                accessibilityRole="button"
                accessibilityLabel={t("settings.dataManagement.restoreTitle")}
            >
                <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center flex-1 mr-3">
                        <View className="w-7 items-center justify-center mr-4">
                            <Ionicons
                                name="cloud-download-outline"
                                size={22}
                                color={colors.success}
                            />
                        </View>
                        <View className="flex-1">
                            <Text className="text-text font-bold text-[16px] mb-0.5">
                                {isRestoring ? t("settings.dataManagement.restoringTitle") : t("settings.dataManagement.restoreTitle")}
                            </Text>
                            <Text className="text-textSecondary text-sm leading-5">
                                {t("settings.dataManagement.restoreDescription")}
                            </Text>
                        </View>
                    </View>
                    <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={colors.textMuted}
                    />
                </View>
            </Pressable>
        </View>
    );
}


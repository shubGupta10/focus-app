import { AnimatedPressable } from "@/components/AnimatedPressable";
import { PermissionModal } from "@/components/modals/PermissionModal";
import { useTheme } from "@/contexts/ThemeContext";
import { usePermissions } from "@/hooks/usePermissions";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface SettingsPermissionsCardProps {
    allPermissionsGranted?: boolean;
    hasUsage?: boolean;
    hasOverlay?: boolean;
    hasBattery?: boolean;
    hasNotification?: boolean;
    requestNotification?: () => void;
    permissionModalVisible?: boolean;
    setPermissionModalVisible?: (visible: boolean) => void;
}

export function SettingsPermissionsCard({
    allPermissionsGranted: propAllGranted,
    permissionModalVisible: propVisible,
    setPermissionModalVisible: propSetVisible,
}: SettingsPermissionsCardProps = {}) {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const [internalVisible, setInternalVisible] = useState(false);
    const { allPermissionsGranted: hookAllGranted } = usePermissions();

    const isVisible = propVisible ?? internalVisible;
    const setVisible = propSetVisible ?? setInternalVisible;
    const allPermissionsGranted = propAllGranted ?? hookAllGranted;

    return (
        <View className="px-6 mb-5">
            <Text className="text-accent font-bold text-[13px] mb-2.5 ml-2">
                {t("settings.device.section")}
            </Text>

            <AnimatedPressable
                onPress={() => setVisible(true)}
                hapticMode="light"
                scaleTo={0.98}
                className="bg-surfaceElevated rounded-3xl px-5 py-4 flex-row items-center justify-between"
                accessibilityRole="button"
                accessibilityLabel={`${t("settings.device.permissionsTitle")}, ${allPermissionsGranted ? t("settings.device.allActive") : t("settings.device.setupNeeded")}`}
            >
                <View className="flex-row items-center flex-1 pr-3">
                    <View className="w-7 items-center justify-center mr-4">
                        <Ionicons
                            name="shield-checkmark-outline"
                            size={22}
                            color={allPermissionsGranted ? colors.textSecondary : colors.warning}
                        />
                    </View>
                    <View className="flex-1">
                        <Text className="text-text font-bold text-[16px] mb-0.5">{t("settings.device.permissionsTitle")}</Text>
                        <Text className="text-textSecondary text-sm leading-5" numberOfLines={2}>
                            {t("settings.device.permissionsDescription")}
                        </Text>
                    </View>
                </View>

                <View className="flex-row items-center gap-1.5">
                    <View className={`px-2.5 py-1 rounded-full ${allPermissionsGranted ? 'bg-successMuted' : 'bg-warningMuted'}`}>
                        <Text className={`text-[10px] font-bold ${allPermissionsGranted ? 'text-success' : 'text-warning'}`}>
                            {allPermissionsGranted ? t("settings.device.allActive") : t("settings.device.setupNeeded")}
                        </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>
            </AnimatedPressable>

            <PermissionModal
                visible={isVisible}
                onClose={() => setVisible(false)}
            />
        </View>
    );
}

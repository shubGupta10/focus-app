import { PermissionModal } from "@/components/modals/PermissionModal";
import { usePermissions } from "@/hooks/usePermissions";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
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
    const [internalVisible, setInternalVisible] = useState(false);
    const { allPermissionsGranted: hookAllGranted } = usePermissions();

    const isVisible = propVisible ?? internalVisible;
    const setVisible = propSetVisible ?? setInternalVisible;
    const allPermissionsGranted = propAllGranted ?? hookAllGranted;

    return (
        <View className="px-6 mb-6">
            <Text className="text-accent font-bold text-sm tracking-widest uppercase mb-3 ml-2">
                {t("settings.device.section")}
            </Text>

            <View
                className="bg-surfaceElevated border border-border rounded-3xl p-5"
                style={{
                    elevation: 2,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.06,
                    shadowRadius: 10,
                }}
            >
                <View className="flex-row items-center justify-between mb-3">
                    <Text className="text-text font-bold text-[16px]">{t("settings.device.permissionsTitle")}</Text>
                    <View className={`px-3 py-1.5 rounded-full ${allPermissionsGranted ? 'bg-successMuted' : 'bg-warningMuted'}`}>
                        <Text className={`text-[11px] font-bold tracking-widest uppercase ${allPermissionsGranted ? 'text-success' : 'text-warning'}`}>
                            {allPermissionsGranted ? t("settings.device.allActive") : t("settings.device.setupNeeded")}
                        </Text>
                    </View>
                </View>

                <Text className="text-textSecondary text-sm leading-5 mb-5">
                    {t("settings.device.permissionsDescription")}
                </Text>

                <Pressable
                    onPress={() => setVisible(true)}
                    className="bg-accent py-3 px-6 rounded-full items-center justify-center active:opacity-80 self-end"
                >
                    <Text className="text-accentForeground font-bold text-[14px] tracking-wide">
                        {allPermissionsGranted ? t("settings.device.reviewButton") : t("settings.device.grantButton")}
                    </Text>
                </Pressable>
            </View>

            <PermissionModal
                visible={isVisible}
                onClose={() => setVisible(false)}
            />
        </View>
    );
}

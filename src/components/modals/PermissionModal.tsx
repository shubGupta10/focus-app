import { AnimatedPressable } from "@/components/AnimatedPressable";
import { SpringPressable } from "@/components/SpringPressable";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { cssInterop } from "nativewind";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import FocusBlocker from "../../../modules/focus-blocker/src/FocusBlockerModule";
import { useTheme } from "../../contexts/ThemeContext";
import { usePermissions } from "@/hooks/usePermissions";
import { useTranslation } from "react-i18next";

cssInterop(Ionicons, {
    className: {
        target: "style",
        nativeStyleToProp: {
            color: true,
        },
    },
});

interface PermissionModalProps {
    visible: boolean;
    onClose: () => void;
    hasUsage?: boolean;
    hasOverlay?: boolean;
    hasBattery?: boolean;
    hasNotification?: boolean;
    requestNotification?: () => void;
}

export function PermissionRow({
    label,
    description,
    isGranted,
    onRequest,
    accessibilityLabel,
    accessibilityHint,
    surfaceClassName = "bg-surface",
    isFirst,
    isLast,
}: {
    label: string;
    description: string;
    isGranted: boolean;
    onRequest: () => void;
    accessibilityLabel: string;
    accessibilityHint: string;
    surfaceClassName?: string;
    isFirst?: boolean;
    isLast?: boolean;
}) {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const hasGroupedCorners = isFirst !== undefined && isLast !== undefined;
    const groupedRadiusStyle = hasGroupedCorners
        ? {
            borderTopLeftRadius: isFirst ? 24 : 6,
            borderTopRightRadius: isFirst ? 24 : 6,
            borderBottomLeftRadius: isLast ? 24 : 6,
            borderBottomRightRadius: isLast ? 24 : 6,
        }
        : undefined;

    return (
        <AnimatedPressable
            className={`px-5 py-4 ${hasGroupedCorners ? "" : "rounded-2xl"} flex-row justify-between items-center ${isGranted ? 'bg-successMuted' : surfaceClassName
                }`}
            style={groupedRadiusStyle}
            onPress={isGranted ? undefined : onRequest}
            disabled={isGranted}
            scaleTo={0.98}
            hapticMode="light"
            accessibilityRole={isGranted ? "text" : "button"}
            accessibilityLabel={accessibilityLabel}
            accessibilityHint={isGranted ? t("permissions.alreadyGrantedHint") : accessibilityHint}
        >
            <View className="flex-1 mr-3">
                <View className="flex-row items-center mb-0.5">
                    <Text className="text-text font-bold text-base mr-2">{label}</Text>
                    <Text className={`text-[11px] font-bold ${isGranted ? 'text-success' : 'text-warning'}`}>
                        {isGranted ? t("permissions.statusGranted") : t("permissions.statusSetup")}
                    </Text>
                </View>
                <Text className="text-textSecondary text-xs">{description}</Text>
            </View>

            {isGranted ? (
                <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            ) : (
                <Ionicons name="chevron-forward" size={20} color={colors.textSecondary} />
            )}
        </AnimatedPressable>
    );
}

export function PermissionModal({
    visible,
    onClose,
    hasUsage: propHasUsage,
    hasOverlay: propHasOverlay,
    hasBattery: propHasBattery,
    hasNotification: propHasNotification,
    requestNotification: propRequestNotification,
}: PermissionModalProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode } = useTheme();
    const permissions = usePermissions();

    const hasUsage = propHasUsage ?? permissions.hasUsage;
    const hasOverlay = propHasOverlay ?? permissions.hasOverlay;
    const hasBattery = propHasBattery ?? permissions.hasBattery;
    const hasNotification = propHasNotification ?? permissions.hasNotification;
    const requestNotification = propRequestNotification ?? permissions.requestNotification;

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
            <View className="flex-1 justify-center items-center p-5">
                <BlurView
                    intensity={isDarkMode ? 25 : 45}
                    tint={isDarkMode ? "dark" : "light"}
                    style={StyleSheet.absoluteFill}
                />
                <View style={{ backgroundColor: colors.scrim }} className="absolute inset-0" />
                <Pressable
                    className="absolute inset-0"
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel={t("permissions.closeA11y")}
                />
                <View
                    className="bg-surfaceElevated w-full max-w-sm rounded-[28px] p-6"
                    style={{
                        elevation: 6,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 8 },
                        shadowOpacity: 0.12,
                        shadowRadius: 16,
                    }}
                >
                    <View className="flex-row justify-between items-center mb-3">
                        <Text className="text-text text-xl font-black tracking-tight">{t("permissions.modalTitle")}</Text>
                        <AnimatedPressable
                            className="w-10 h-10 rounded-full bg-surface items-center justify-center"
                            onPress={onClose}
                            scaleTo={0.88}
                            hapticMode="light"
                            hitSlop={12}
                            accessibilityRole="button"
                            accessibilityLabel={t("permissions.closeA11y")}
                        >
                            <Ionicons name="close" size={20} color={colors.textSecondary} />
                        </AnimatedPressable>
                    </View>
                    <Text className="text-textSecondary text-sm leading-5 mb-5 font-medium">
                        {t("permissions.modalDescription")}
                    </Text>

                    <View className="gap-3">
                        <PermissionRow
                            label={t("permissions.items.usage.label")}
                            description={t("permissions.items.usage.description")}
                            isGranted={hasUsage}
                            onRequest={() => FocusBlocker.requestUsagePermission()}
                            accessibilityLabel={t("permissions.items.usage.a11yLabel")}
                            accessibilityHint={t("permissions.items.usage.a11yHint")}
                        />
                        <PermissionRow
                            label={t("permissions.items.overlay.label")}
                            description={t("permissions.items.overlay.description")}
                            isGranted={hasOverlay}
                            onRequest={() => FocusBlocker.requestOverlayPermission()}
                            accessibilityLabel={t("permissions.items.overlay.a11yLabel")}
                            accessibilityHint={t("permissions.items.overlay.a11yHint")}
                        />
                        <PermissionRow
                            label={t("permissions.items.battery.label")}
                            description={t("permissions.items.battery.description")}
                            isGranted={hasBattery}
                            onRequest={() => FocusBlocker.requestBatteryPermission()}
                            accessibilityLabel={t("permissions.items.battery.a11yLabel")}
                            accessibilityHint={t("permissions.items.battery.a11yHint")}
                        />
                        <PermissionRow
                            label={t("permissions.items.notifications.label")}
                            description={t("permissions.items.notifications.description")}
                            isGranted={hasNotification}
                            onRequest={requestNotification}
                            accessibilityLabel={t("permissions.items.notifications.a11yLabel")}
                            accessibilityHint={t("permissions.items.notifications.a11yHint")}
                        />
                    </View>

                    <SpringPressable
                        animation="pill"
                        className="mt-6 w-full bg-accent py-4 rounded-full items-center justify-center"
                        onPress={onClose}
                        hapticMode="light"
                        accessibilityRole="button"
                        accessibilityLabel={t("permissions.doneA11y")}
                    >
                        <Text className="text-accentForeground font-bold text-base">{t("common.actions.done")}</Text>
                    </SpringPressable>
                </View>
            </View>
        </Modal>
    );
}

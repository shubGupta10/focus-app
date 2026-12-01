import { PermissionRow } from "@/components/modals/PermissionModal";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { useTheme } from "@/contexts/ThemeContext";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import { Material3Switch } from "@/components/Material3Switch";
import { getAnalyticsEnabled, setAnalyticsEnabled } from "@/utils/analytics";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

interface OnboardingStep3PermissionsProps {
    hasUsage: boolean;
    hasOverlay: boolean;
    hasBattery: boolean;
    hasNotification: boolean;
    requestNotification: () => void;
    allPermissionsGranted: boolean;
    onComplete: () => void;
}

export function OnboardingStep3Permissions({
    hasUsage,
    hasOverlay,
    hasBattery,
    hasNotification,
    requestNotification,
    allPermissionsGranted,
    onComplete
}: OnboardingStep3PermissionsProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const [analyticsAllowed, setAnalyticsAllowed] = useState(true);

    useEffect(() => {
        getAnalyticsEnabled().then(setAnalyticsAllowed);
    }, []);

    const handleToggleAnalytics = (val: boolean) => {
        setAnalyticsAllowed(val);
        setAnalyticsEnabled(val);
    }

    return (
        <View className="flex-1 px-6 justify-between py-6">
            <View className="flex-1 justify-center">
                <Text className="text-text text-3xl font-black tracking-tight mb-2">
                    {t("onboarding.step3.title")}
                </Text>
                <Text className="text-textSecondary text-sm leading-relaxed mb-8">
                    {t("onboarding.step3.subtitle")}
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

                    <View className="p-4 rounded-2xl flex-row justify-between items-center bg-surfaceElevated">
                        <View className="flex-1 mr-3">
                            <Text className="text-text font-bold text-base mb-0.5">
                                {t("onboarding.step3.analyticsTitle")}
                            </Text>
                            <Text className="text-textSecondary text-xs leading-4">
                                {t("onboarding.step3.analyticsBody")}
                            </Text>
                        </View>
                        <Material3Switch
                            value={analyticsAllowed}
                            onValueChange={handleToggleAnalytics}
                        />
                    </View>
                </View>
            </View>

            <Pressable
                onPress={onComplete}
                className="bg-accent py-4 rounded-full items-center justify-center active:opacity-90 mt-4"
                accessibilityRole="button"
                accessibilityLabel={t("onboarding.step3.finishA11y")}
            >
                <Text className="text-accentForeground font-bold text-[15px] tracking-wide">
                    {allPermissionsGranted ? t("onboarding.step3.startFocusing") : t("onboarding.step3.completeSetup")}
                </Text>
            </Pressable>
        </View>
    );
}

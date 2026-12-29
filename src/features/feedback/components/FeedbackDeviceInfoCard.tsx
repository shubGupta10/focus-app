import { Material3Switch } from "@/components/Material3Switch";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface FeedbackDeviceInfoCardProps {
    appVersion: string;
    osVersion: string;
    includeDeviceInfo: boolean;
    onToggleDeviceInfo: (val: boolean) => void;
}

export function FeedbackDeviceInfoCard({
    appVersion,
    osVersion,
    includeDeviceInfo,
    onToggleDeviceInfo,
}: FeedbackDeviceInfoCardProps) {
    const { t } = useTranslation();

    return (
        <View className="bg-surfaceElevated rounded-3xl px-5 py-4 flex-row items-center justify-between mb-6">
            <View className="flex-1 mr-4">
                <Text className="text-text font-bold text-base mb-1">
                    {t("feedback.includeDeviceInfo")}
                </Text>
                <Text className="text-xs text-textMuted">
                    {t("feedback.deviceInfoValue", { appVersion, osVersion })}
                </Text>
            </View>
            <Material3Switch
                value={includeDeviceInfo}
                onValueChange={onToggleDeviceInfo}
            />
        </View>
    );
}

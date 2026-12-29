import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface SettingsDangerZoneCardProps {
    resetAllData: () => void;
}

export function SettingsDangerZoneCard({ resetAllData }: SettingsDangerZoneCardProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="px-6 mb-5 mt-1">
            <Text className="text-destructive font-bold text-[13px] mb-2.5 ml-2">
                {t("settings.dangerZone.section")}
            </Text>

            <View className="bg-surfaceElevated rounded-3xl px-5 py-4">
                <View className="flex-row items-start mb-4">
                    <View className="w-7 items-center justify-center mr-4 mt-0.5">
                        <Ionicons name="trash-outline" size={22} color={colors.destructive} />
                    </View>
                    <View className="flex-1">
                        <Text className="text-text font-bold text-[16px] mb-0.5">{t("settings.dangerZone.resetTitle")}</Text>
                        <Text className="text-textSecondary text-sm leading-5">
                            {t("settings.dangerZone.resetDescription")}
                        </Text>
                    </View>
                </View>

                <AnimatedPressable
                    onPress={resetAllData}
                    scaleTo={0.94}
                    hapticMode="heavy"
                    className="bg-destructive py-2.5 px-5 rounded-full items-center justify-center self-end"
                    accessibilityRole="button"
                    accessibilityLabel={t("settings.dangerZone.deleteA11y")}
                >
                    <Text
                        className="font-bold text-[14px]"
                        style={{ color: colors.destructiveForeground }}
                    >
                        {t("settings.dangerZone.deleteButton")}
                    </Text>
                </AnimatedPressable>
            </View>
        </View>
    );
}

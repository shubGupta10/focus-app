import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface SettingsDangerZoneCardProps {
    resetAllData: () => void;
}

export function SettingsDangerZoneCard({ resetAllData }: SettingsDangerZoneCardProps) {
    const { t } = useTranslation();
    const { isDarkMode } = useTheme();

    return (
        <View className="px-6 mb-6 mt-2">
            <Text className="text-destructive font-bold text-sm tracking-widest uppercase mb-3 ml-2">
                {t("settings.dangerZone.section")}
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
                <View className="mb-5">
                    <Text className="text-text font-bold text-[16px] mb-1">{t("settings.dangerZone.resetTitle")}</Text>
                    <Text className="text-textSecondary text-sm leading-5">
                        {t("settings.dangerZone.resetDescription")}
                    </Text>
                </View>

                <AnimatedPressable
                    onPress={resetAllData}
                    scaleTo={0.94}
                    hapticMode="heavy"
                    className="bg-destructive py-3 px-6 rounded-full items-center justify-center self-end"
                    accessibilityRole="button"
                    accessibilityLabel={t("settings.dangerZone.deleteA11y")}
                >
                    <Text
                        className="font-bold text-[14px] tracking-wide"
                        style={{ color: isDarkMode ? "#410002" : "#FFFFFF" }}
                    >
                        {t("settings.dangerZone.deleteButton")}
                    </Text>
                </AnimatedPressable>
            </View>
        </View>
    );
}

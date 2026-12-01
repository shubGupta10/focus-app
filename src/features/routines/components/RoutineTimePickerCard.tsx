import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { formatTime12Hour } from "@/utils/routineScheduler";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface RoutineTimePickerCardProps {
    startTime: string;
    endTime: string;
    durationLabel: string;
    onSelectStartTime: () => void;
    onSelectEndTime: () => void;
}

export function RoutineTimePickerCard({
    startTime,
    endTime,
    durationLabel,
    onSelectStartTime,
    onSelectEndTime
}: RoutineTimePickerCardProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="mb-7">
            <View className="flex-row items-center justify-between mb-2.5 px-1">
                <Text className="text-textSecondary text-xs font-bold uppercase tracking-wider">
                    {t("routines.editor.timeWindow")}
                </Text>
                <Text className="text-accent text-xs font-semibold">
                    {t("routines.editor.durationLabel", { duration: durationLabel })}
                </Text>
            </View>

            <View className="flex-row items-center justify-between">
                <AnimatedPressable
                    onPress={onSelectStartTime}
                    hapticMode="light"
                    scaleTo={0.96}
                    className="flex-1 bg-surfaceElevated border border-border rounded-3xl p-5 mr-2"
                    style={{
                        elevation: 2,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.06,
                        shadowRadius: 10,
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t("routines.editor.selectStartA11y")}
                >
                    <Text className="text-textSecondary text-xs font-medium mb-1.5">{t("routines.editor.starts")}</Text>
                    <View className="flex-row items-center justify-between">
                        <Text className="text-text font-black text-xl tracking-tight">
                            {formatTime12Hour(startTime)}
                        </Text>
                        <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                    </View>
                </AnimatedPressable>

                <AnimatedPressable
                    onPress={onSelectEndTime}
                    hapticMode="light"
                    scaleTo={0.96}
                    className="flex-1 bg-surfaceElevated border border-border rounded-3xl p-5 ml-2"
                    style={{
                        elevation: 2,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 4 },
                        shadowOpacity: 0.06,
                        shadowRadius: 10,
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={t("routines.editor.selectEndA11y")}
                >
                    <Text className="text-textSecondary text-xs font-medium mb-1.5">{t("routines.editor.ends")}</Text>
                    <View className="flex-row items-center justify-between">
                        <Text className="text-text font-black text-xl tracking-tight">
                            {formatTime12Hour(endTime)}
                        </Text>
                        <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                    </View>
                </AnimatedPressable>
            </View>
        </View>
    );
}

import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ShieldIcon } from "@/components/ShieldIcon";
import { useTheme } from "@/contexts/ThemeContext";
import { Last7DayItem } from "@/features/stats/db/statsRepository";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface Last7DaysCardProps {
    days: Last7DayItem[];
    restorableStreak?: number;
}

export function Last7DaysCard({ days, restorableStreak = 0 }: Last7DaysCardProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    let lastCompletedIdx = -1;
    for (let i = days.length - 1; i >= 0; i--) {
        if (days[i].completed) {
            lastCompletedIdx = i;
            break;
        }
    }

    return (
        <View
            className="bg-surfaceElevated border border-border rounded-3xl p-5 mb-6"
            style={{
                elevation: 2,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.06,
                shadowRadius: 10,
            }}
        >
            <Text className="text-textSecondary font-bold text-xs tracking-widest uppercase mb-4">
                {t("streak.last7Days.title")}
            </Text>

            <View className="flex-row justify-between items-center">
                {days.map((day, index) => {
                    const isMissedRecoverable =
                        restorableStreak > 0 &&
                        !day.completed &&
                        !day.isToday &&
                        (lastCompletedIdx === -1 || index > lastCompletedIdx);

                    const circle = (
                        <View
                            className="w-9 h-9 rounded-full items-center justify-center"
                            style={{
                                backgroundColor: day.completed
                                    ? colors.accent
                                    : day.isToday || isMissedRecoverable
                                        ? "transparent"
                                        : colors.surface,
                                borderWidth: day.isToday ? 1.5 : isMissedRecoverable ? 1 : 0,
                                borderStyle: isMissedRecoverable ? "dashed" : "solid",
                                borderColor: day.isToday
                                    ? colors.accent
                                    : isMissedRecoverable
                                        ? colors.textMuted
                                        : "transparent",
                            }}
                        >
                            {day.completed ? (
                                <Ionicons
                                    name="checkmark"
                                    size={19}
                                    color={colors.accentForeground}
                                />
                            ) : isMissedRecoverable ? (
                                <ShieldIcon size={15} color={colors.textSecondary} />
                            ) : null}
                        </View>
                    );

                    return (
                        <View key={day.dateStr} className="items-center">
                            <Text
                                className={`text-xs mb-2.5 ${day.isToday ? "text-text font-bold" : "text-textSecondary font-medium"
                                    }`}
                            >
                                {day.dayKey ? t(`common.days.short.${day.dayKey}`) : day.dayLabel}
                            </Text>

                            {day.completed ? (
                                <AnimatedPressable
                                    onPress={() =>
                                        router.push({
                                            pathname: "/day-details",
                                            params: { dateStr: day.dateStr },
                                        })
                                    }
                                    hapticMode="light"
                                    scaleTo={0.9}
                                >
                                    {circle}
                                </AnimatedPressable>
                            ) : (
                                circle
                            )}
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

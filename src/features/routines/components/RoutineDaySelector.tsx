import { AnimatedPressable } from "@/components/AnimatedPressable";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

const DAYS = [
    { key: "mo", value: 1 },
    { key: "tu", value: 2 },
    { key: "we", value: 3 },
    { key: "th", value: 4 },
    { key: "fr", value: 5 },
    { key: "sa", value: 6 },
    { key: "su", value: 7 }
];

interface RoutineDaySelectorProps {
    selectedDays: Set<number>;
    onToggleDay: (day: number) => void;
}

export function RoutineDaySelector({
    selectedDays,
    onToggleDay
}: RoutineDaySelectorProps) {
    const { t } = useTranslation();

    return (
        <View className="mb-7">
            <Text className="text-textSecondary text-xs font-bold uppercase tracking-wider mb-2.5 px-1">
                {t("routines.editor.activeDays")}
            </Text>
            <View className="flex-row justify-between">
                {DAYS.map((day) => {
                    const isSelected = selectedDays.has(day.value);
                    const label = t(`common.days.short.${day.key}`);
                    return (
                        <AnimatedPressable
                            key={day.value}
                            onPress={() => onToggleDay(day.value)}
                            hapticMode="light"
                            scaleTo={0.88}
                            className={`w-11 h-11 rounded-full items-center justify-center ${isSelected ? "bg-accent" : "bg-surfaceElevated border border-border"
                                }`}
                            accessibilityRole="checkbox"
                            accessibilityState={{ checked: isSelected }}
                            accessibilityLabel={`${label}, ${isSelected ? t("common.days.activeState") : t("common.days.inactiveState")}`}
                        >
                            <Text
                                className={`font-black text-sm ${isSelected ? "text-accentForeground" : "text-textSecondary"
                                    }`}
                            >
                                {label}
                            </Text>
                        </AnimatedPressable>
                    );
                })}
            </View>
        </View>
    );
}

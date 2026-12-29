import { SpringPressable } from "@/components/SpringPressable";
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
            <Text className="text-accent text-[13px] font-bold mb-2.5 ml-1">
                {t("routines.editor.activeDays")}
            </Text>
            <View className="flex-row gap-1.5">
                {DAYS.map((day) => {
                    const isSelected = selectedDays.has(day.value);
                    const label = t(`common.days.short.${day.key}`);
                    return (
                        <SpringPressable
                            key={day.value}
                            animation="tile"
                            baseRadius={isSelected ? 22 : 12}
                            pressedRadius={isSelected ? 12 : 22}
                            onPress={() => onToggleDay(day.value)}
                            hapticMode="light"
                            className={`flex-1 h-11 items-center justify-center ${isSelected ? "bg-accent" : "bg-surfaceElevated"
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
                        </SpringPressable>
                    );
                })}
            </View>
        </View>
    );
}

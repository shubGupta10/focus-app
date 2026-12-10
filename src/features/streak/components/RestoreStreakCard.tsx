import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { useState } from "react";
import { Text, View } from "react-native";

interface RestoreStreakCardProps {
    restorableStreak: number;
    streakShields: number;
    restorableUntil: number;
    onPressRestore: () => void;
}

export function RestoreStreakCard({
    restorableStreak,
    streakShields,
    restorableUntil,
    onPressRestore,
}: RestoreStreakCardProps) {
    const { colors } = useTheme();
    const [now] = useState(() => Date.now());

    if (restorableStreak <= 0) {
        return null;
    }

    const canRestore = streakShields > 0;
    const msRemaining = Math.max(0, restorableUntil - now);
    const daysLeft = restorableUntil > 0 ? Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000))) : 0;
    const deadlineText = daysLeft > 0 ? ` · ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left` : "";

    return (
        <View
            className="bg-surfaceElevated border border-border rounded-3xl p-5 mb-6 flex-row items-center justify-between gap-4"
            style={{
                elevation: 2,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.06,
                shadowRadius: 10,
            }}
        >
            <View className="flex-1">
                <Text className="text-text font-bold text-[16px] leading-5">
                    {restorableStreak}-day streak ended
                </Text>
                <Text className="text-textSecondary text-[13px] leading-5 mt-1.5 font-medium">
                    {canRestore
                        ? `Use 1 shield to restore${deadlineText}`
                        : `Earn a shield to restore${deadlineText}`}
                </Text>
            </View>

            {canRestore ? (
                <AnimatedPressable
                    onPress={onPressRestore}
                    hapticMode="medium"
                    scaleTo={0.96}
                    className="px-5 min-h-[44px] rounded-full items-center justify-center"
                    style={{ backgroundColor: colors.accent }}
                    accessibilityRole="button"
                    accessibilityLabel={`Restore ${restorableStreak}-day streak`}
                >
                    <Text
                        className="font-bold text-sm"
                        style={{ color: colors.accentForeground }}
                    >
                        Restore
                    </Text>
                </AnimatedPressable>
            ) : null}
        </View>
    );
}

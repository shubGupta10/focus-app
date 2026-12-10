import { ShieldIcon } from "@/components/ShieldIcon";
import { useTheme } from "@/contexts/ThemeContext";
import { Text, View } from "react-native";

interface StreakHeroProps {
    currentStreak: number;
    longestStreak: number;
    streakShields: number;
    showPassiveShield?: boolean;
}

export function StreakHero({
    currentStreak,
    longestStreak,
    streakShields,
    showPassiveShield = true,
}: StreakHeroProps) {
    const { colors } = useTheme();

    return (
        <View className="items-center pt-4 pb-6">
            <Text
                className="text-text font-black tabular-nums mb-1.5"
                style={{ fontSize: 92, lineHeight: 98, letterSpacing: -3 }}
            >
                {currentStreak}
            </Text>

            <Text className="text-textSecondary text-base font-medium mb-1.5">
                day streak
            </Text>

            <Text className="text-textMuted text-xs font-medium">
                Best streak: {longestStreak} {longestStreak === 1 ? "day" : "days"}
            </Text>

            {showPassiveShield && streakShields > 0 ? (
                <View className="flex-row items-center px-3.5 py-1.5 rounded-full bg-surfaceElevated border border-border mt-4">
                    <View style={{ marginRight: 6 }}>
                        <ShieldIcon size={14} color={colors.textSecondary} />
                    </View>
                    <Text className="text-textSecondary text-xs font-semibold">
                        {streakShields} Streak {streakShields === 1 ? "shield" : "shields"} ready
                    </Text>
                </View>
            ) : null}
        </View>
    );
}

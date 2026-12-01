import { useAnalytics } from "@/hooks/useAnalytics";
import { useUserStats } from "@/hooks/useUserStats";
import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function StreakAndBlockedCard() {
    const { t } = useTranslation();
    const { stats } = useUserStats();
    const { totalBlockedThisWeek } = useAnalytics();

    return (
        <View className="flex-row items-stretch mb-4" style={{ gap: 16 }}>
            <View className="flex-1 bg-surfaceElevated border border-border rounded-3xl p-6 shadow-sm" style={{ elevation: 2 }}>
                <Text className="text-textSecondary font-medium text-[11px] uppercase tracking-widest mb-3">
                    {t("progress.streakCard.dayStreak")}
                </Text>
                <Text className="text-accent font-black text-4xl tabular-nums leading-none mb-1">
                    {stats.current_streak}
                </Text>
                <Text className="text-textSecondary text-xs font-medium mt-1">
                    {t("progress.streakCard.best", { count: stats.longest_streak })}
                </Text>
            </View>

            <View className="flex-1 bg-surfaceElevated border border-border rounded-3xl p-6 shadow-sm" style={{ elevation: 2 }}>
                <Text className="text-textSecondary font-medium text-[11px] uppercase tracking-widest mb-3">
                    {t("progress.streakCard.appsBlocked")}
                </Text>
                <Text className="text-text font-black text-4xl tabular-nums leading-none mb-1">
                    {totalBlockedThisWeek}
                </Text>
                <Text className="text-textSecondary text-xs font-medium mt-1">
                    {t("progress.streakCard.thisWeek")}
                </Text>
            </View>
        </View>
    );
}

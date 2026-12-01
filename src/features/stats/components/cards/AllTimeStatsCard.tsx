import { useUserStats } from "@/hooks/useUserStats";
import { Text, View } from "react-native";
import { secondsToHoursAndMinutes } from "../../../../utils/timeUtils";
import { useTranslation } from "react-i18next";
import { useLanguage } from "@/contexts/LanguageContext";

export function AllTimeStatsCard() {
    const { t } = useTranslation();
    const { dateLocale } = useLanguage();
    const { stats, totalSessionsCount } = useUserStats();
    const { hours: allTimeHours, minutes: allTimeMinutes } = secondsToHoursAndMinutes(stats.total_focus_seconds);

    return (
        <View className="bg-surfaceElevated rounded-3xl p-6 mb-4 border border-border" style={{ elevation: 2 }}>
            <Text className="text-textSecondary font-medium text-[11px] uppercase tracking-widest mb-6">
                {t("progress.allTime.title")}
            </Text>

            <View className="flex-row items-start justify-between">
                <View className="flex-1 items-center">
                    <Text className="text-text font-black text-2xl tracking-tight tabular-nums mb-1">
                        {t("common.time.hoursMinutesShort", { hours: allTimeHours, minutes: allTimeMinutes })}
                    </Text>
                    <Text className="text-textSecondary text-xs font-semibold text-center">
                        {t("progress.allTime.totalFocus")}
                    </Text>
                </View>

                <View className="w-[2px] h-10 bg-surface self-center mx-2 rounded-full" />

                <View className="flex-1 items-center">
                    <Text className="text-text font-black text-2xl tracking-tight tabular-nums mb-1">
                        {totalSessionsCount}
                    </Text>
                    <Text className="text-textSecondary text-xs font-semibold text-center">
                        {t("progress.allTime.sessions")}
                    </Text>
                </View>

                <View className="w-[2px] h-10 bg-surface self-center mx-2 rounded-full" />

                <View className="flex-1 items-center">
                    <Text className="text-text font-black text-2xl tracking-tight tabular-nums mb-1">
                        {stats.total_coins.toLocaleString(dateLocale)}
                    </Text>
                    <Text className="text-textSecondary text-xs font-semibold text-center">
                        {t("progress.allTime.coins")}
                    </Text>
                </View>
            </View>
        </View>
    );
}

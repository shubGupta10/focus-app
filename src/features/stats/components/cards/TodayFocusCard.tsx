import { InfoSheet } from "@/components/InfoSheet";
import { useUserStats } from "@/hooks/useUserStats";
import { secondsToHoursAndMinutes } from "@/utils/timeUtils";
import { Text, View } from "react-native";
import { formatCoinBalance } from "../../utils/stats_utils";
import { useTranslation } from "react-i18next";

export function TodayFocusCard() {
    const { t } = useTranslation();
    const { todayStats, stats } = useUserStats();
    const { hours: todayHours, minutes: todayMinutes } = secondsToHoursAndMinutes(
        todayStats.today_focus_seconds
    );
    const hasFocusToday = todayStats.today_focus_seconds > 0;


    return (
        <View className="mb-9">
            <View className="flex-row justify-between items-start mb-7">
                <View>
                    <Text className="text-text font-black text-3xl tracking-tight">
                        {t("progress.title")}
                    </Text>
                    {/* <Text className="text-textSecondary font-medium text-sm mt-1">
                        {todayDateFormatted}
                    </Text> */}
                </View>

                <InfoSheet
                    title={t("progress.coinsInfo.title")}
                    description={t("progress.coinsInfo.description")}
                />
            </View>

            <View className="mb-8">
                <Text className="text-textSecondary font-bold text-xs uppercase tracking-wider mb-2.5">
                    {t("progress.focusedToday")}
                </Text>

                <View className="flex-row items-baseline mb-2">
                    {todayHours > 0 ? (
                        <>
                            <Text className="text-text font-black text-6xl tracking-tight leading-none">
                                {todayHours}
                            </Text>
                            <Text className="text-textSecondary font-bold text-2xl ml-1 mr-3">
                                {t("common.time.hourUnit")}
                            </Text>
                            <Text className="text-text font-black text-6xl tracking-tight leading-none">
                                {todayMinutes}
                            </Text>
                            <Text className="text-textSecondary font-bold text-2xl ml-1">
                                {t("common.time.minuteUnit")}
                            </Text>
                        </>
                    ) : (
                        <>
                            <Text className="text-text font-black text-6xl tracking-tight leading-none">
                                {todayMinutes}
                            </Text>
                            <Text className="text-textSecondary font-bold text-2xl ml-1">
                                {t("common.time.minuteUnit")}
                            </Text>
                        </>
                    )}
                </View>

                <Text className="text-textSecondary font-normal text-base">
                    {hasFocusToday
                        ? t("progress.todaySummary", {
                            count: todayStats.today_sessions,
                            sessionLabel: t("progress.session", { count: todayStats.today_sessions }),
                        })
                        : t("progress.noFocusToday")}
                </Text>
            </View>

            <View className="flex-row items-center justify-between px-1">
                <View className="items-center flex-1 px-1.5">
                    <View className="flex-row items-center justify-center">
                        <Text style={{ fontSize: 16, marginRight: 4 }}>🪙</Text>
                        <Text
                            className="text-accent font-black text-2xl tracking-tight tabular-nums leading-none"
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                        >
                            {formatCoinBalance(stats.total_coins)}
                        </Text>
                    </View>
                    <Text className="text-textSecondary font-bold text-[11px] uppercase tracking-wider mt-2 text-center" numberOfLines={1}>
                        {t("progress.metrics.coinBalance")}
                    </Text>
                </View>

                <View className="w-px h-8 bg-border" />

                <View className="items-center flex-1 px-1.5">
                    <View className="flex-row items-baseline justify-center">
                        <Text className="text-text font-black text-2xl tracking-tight tabular-nums leading-none">
                            {stats.current_streak}
                        </Text>
                        <Text className="text-textSecondary font-semibold text-xs ml-1">
                            {t("common.time.day", { count: stats.current_streak })}
                        </Text>
                    </View>
                    <Text className="text-textSecondary font-bold text-[11px] uppercase tracking-wider mt-2 text-center" numberOfLines={1}>
                        {t("progress.metrics.dayStreak")}
                    </Text>
                </View>

                <View className="w-px h-8 bg-border" />

                <View className="items-center flex-1 px-1.5">
                    <View className="flex-row items-baseline justify-center">
                        <Text className="text-text font-black text-2xl tracking-tight tabular-nums leading-none">
                            {stats.longest_streak}
                        </Text>
                        <Text className="text-textSecondary font-semibold text-xs ml-1">
                            {t("common.time.day", { count: stats.longest_streak })}
                        </Text>
                    </View>
                    <Text className="text-textSecondary font-bold text-[11px] uppercase tracking-wider mt-2 text-center" numberOfLines={1}>
                        {t("progress.metrics.bestStreak")}
                    </Text>
                </View>
            </View>
        </View>
    );
}

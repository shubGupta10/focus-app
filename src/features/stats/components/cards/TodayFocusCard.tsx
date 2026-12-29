import { AnimatedPressable } from "@/components/AnimatedPressable";
import { CoinIcon } from "@/components/CoinIcon";
import { useTheme } from "@/contexts/ThemeContext";
import { useUserStats } from "@/hooks/useUserStats";
import { secondsToHoursAndMinutes } from "@/utils/timeUtils";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { formatCoinBalance } from "../../utils/stats_utils";
import { useTranslation } from "react-i18next";

export function TodayFocusCard() {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const { todayStats, stats } = useUserStats();
    const { hours: todayHours, minutes: todayMinutes } = secondsToHoursAndMinutes(
        todayStats.today_focus_seconds
    );
    const hasFocusToday = todayStats.today_focus_seconds > 0;


    return (
        <View className="mb-9">
            <View className="mb-8">
                <Text className="text-textSecondary font-bold text-xs uppercase tracking-wider mb-2.5">
                    {t("progress.focusedToday")}
                </Text>

                <View className="flex-row items-baseline mb-2">
                    {todayHours > 0 ? (
                        <>
                            <Text className="text-text font-black text-6xl tracking-tight tabular-nums leading-none">
                                {todayHours}
                            </Text>
                            <Text className="text-textSecondary font-bold text-2xl ml-1 mr-3">
                                {t("common.time.hourUnit")}
                            </Text>
                            <Text className="text-text font-black text-6xl tracking-tight tabular-nums leading-none">
                                {todayMinutes}
                            </Text>
                            <Text className="text-textSecondary font-bold text-2xl ml-1">
                                {t("common.time.minuteUnit")}
                            </Text>
                        </>
                    ) : (
                        <>
                            <Text className="text-text font-black text-6xl tracking-tight tabular-nums leading-none">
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
                        <CoinIcon size={16} />
                        <Text
                            className="text-accent font-black text-2xl tracking-tight tabular-nums leading-none ml-1.5"
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.75}
                        >
                            {formatCoinBalance(stats.total_coins)}
                        </Text>
                    </View>
                    <Text
                        className="text-textSecondary font-bold text-[11px] uppercase tracking-wider mt-2 text-center"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                    >
                        {t("progress.metrics.coinBalance")}
                    </Text>
                </View>

                <View className="w-px h-8 bg-border" />

                <AnimatedPressable
                    onPress={() => router.push("/streak")}
                    hapticMode="light"
                    scaleTo={0.95}
                    className="items-center flex-1 px-1.5"
                    accessibilityRole="button"
                    accessibilityLabel={t("progress.metrics.dayStreak")}
                >
                    <View className="flex-row items-baseline justify-center">
                        <Text className="text-text font-black text-2xl tracking-tight tabular-nums leading-none">
                            {stats.current_streak}
                        </Text>
                        <Text className="text-textSecondary font-semibold text-xs ml-1">
                            {t("common.time.day", { count: stats.current_streak })}
                        </Text>
                    </View>
                    <View className="flex-row items-center justify-center mt-2">
                        <Text
                            className="text-textSecondary font-bold text-[11px] uppercase tracking-wider text-center"
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            minimumFontScale={0.8}
                        >
                            {t("progress.metrics.dayStreak")}
                        </Text>
                        <Ionicons name="chevron-forward" size={11} color={colors.textSecondary} style={{ marginLeft: 3 }} />
                    </View>
                </AnimatedPressable>
            </View>
        </View>
    );
}

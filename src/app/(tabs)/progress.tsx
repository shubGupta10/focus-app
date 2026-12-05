import { InfoSheet } from "@/components/InfoSheet";
import { useTheme } from "@/contexts/ThemeContext";
import { useTranslation } from "react-i18next";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { RecentInterceptionsCard } from "../../features/stats/components/cards/RecentInterceptionsCard";
import { TodayFocusCard } from "../../features/stats/components/cards/TodayFocusCard";
import { WeeklyRhythmCard } from "../../features/stats/components/cards/WeeklyRhythmCard";

export default function ProgressTab() {
    const { t } = useTranslation();
    const { activeStyle } = useTheme();

    return (
        <SafeAreaView className="flex-1 bg-background" style={activeStyle} edges={['top', 'left', 'right']}>
            <View className="flex-row justify-between items-center px-6 pt-5 pb-4">
                <Text className="text-text font-black text-3xl tracking-tight">
                    {t("progress.title")}
                </Text>

                <InfoSheet
                    title={t("progress.coinsInfo.title")}
                    description={t("progress.coinsInfo.description")}
                />
            </View>

            <ScrollView
                className="flex-1 px-6"
                contentContainerStyle={{ paddingBottom: 24, paddingTop: 8 }}
                showsVerticalScrollIndicator={false}
            >
                <TodayFocusCard />
                <WeeklyRhythmCard />
                <RecentInterceptionsCard />
            </ScrollView>
        </SafeAreaView>
    );
}
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlobalLoader } from "@/components/GlobalLoader";
import { InfoSheet } from "@/components/InfoSheet";
import { useTheme } from "@/contexts/ThemeContext";
import { Last7DaysCard } from "@/features/streak/components/Last7DaysCard";
import { MilestonesTimeline } from "@/features/streak/components/MilestonesTimeline";
import { RestoreStreakCard } from "@/features/streak/components/RestoreStreakCard";
import { RestoreStreakModal } from "@/features/streak/components/RestoreStreakModal";
import { StreakHero } from "@/features/streak/components/StreakHero";
import { useStreakController } from "@/features/streak/hooks/useStreakController";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

export default function StreakScreen() {
    const { activeStyle, colors } = useTheme();
    const insets = useSafeAreaInsets();
    const {
        details,
        claimedIds,
        isLoading,
        claimingId,
        bestStreak,
        reachedCount,
        nextMilestone,
        isRestoreModalVisible,
        isRestoring,
        openRestoreModal: openRestoreModal,
        closeRestoreModal,
        handleClaimMilestone,
        handleConfirmRestore,
    } = useStreakController();

    return (
        <SafeAreaView className="flex-1 bg-background" style={activeStyle} edges={["top", "bottom"]}>

            <View className="flex-row items-center justify-between px-6 pt-5 pb-4">
                <View className="flex-row items-center">
                    <AnimatedPressable
                        onPress={() => router.back()}
                        hapticMode="light"
                        scaleTo={0.88}
                        className="w-12 h-12 rounded-full bg-surfaceElevated border border-border items-center justify-center mr-4 shadow-sm"
                        style={{ elevation: 2 }}
                        accessibilityRole="button"
                        accessibilityLabel="Go back"
                    >
                        <Ionicons name="chevron-back" size={22} color={colors.text} />
                    </AnimatedPressable>
                    <Text className="text-text font-black text-2xl tracking-tight">
                        Streak
                    </Text>
                </View>

                <InfoSheet
                    title="How Streaks Work"
                    description={
                        "Complete at least one focus session each day to build your daily streak. Reaching milestones unlocks coins, Streak Shields, and Orb animations, and earned milestones stay unlocked even if your streak resets.\n\nIf you miss a day and your streak breaks, you can spend 1 Streak Shield within 7 days to restore your previous streak."
                    }
                />
            </View>

            {isLoading && details.last7Days.length === 0 ? (
                <View className="flex-1 items-center justify-center">
                    <GlobalLoader size="large" color={colors.accent} />
                </View>
            ) : (
                <ScrollView
                    className="flex-1 px-6"
                    contentContainerStyle={{
                        paddingTop: 8,
                        paddingBottom: Math.max(insets.bottom, 16) + 32,
                    }}
                    showsVerticalScrollIndicator={false}
                >
                    <StreakHero
                        currentStreak={details.currentStreak}
                        longestStreak={details.longestStreak}
                        streakShields={details.streakShields}
                        showPassiveShield={details.restorableStreak <= 0}
                    />

                    <RestoreStreakCard
                        restorableStreak={details.restorableStreak}
                        streakShields={details.streakShields}
                        restorableUntil={details.restorableUntil}
                        onPressRestore={openRestoreModal}
                    />

                    <Last7DaysCard
                        days={details.last7Days}
                        restorableStreak={details.restorableStreak}
                    />

                    <MilestonesTimeline
                        currentStreak={details.currentStreak}
                        bestStreak={bestStreak}
                        reachedCount={reachedCount}
                        claimedIds={claimedIds}
                        claimingId={claimingId}
                        nextMilestoneId={nextMilestone?.id ?? null}
                        onClaim={handleClaimMilestone}
                    />
                </ScrollView>
            )}

            <RestoreStreakModal
                visible={isRestoreModalVisible}
                onClose={closeRestoreModal}
                onConfirmRestore={handleConfirmRestore}
                restorableStreak={details.restorableStreak}
                streakShields={details.streakShields}
                restorableUntil={details.restorableUntil}
                isCompletedToday={details.isCompletedToday}
                isRestoring={isRestoring}
            />
        </SafeAreaView>
    );
}

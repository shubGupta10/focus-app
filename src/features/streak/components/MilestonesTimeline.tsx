import { AnimatedPressable } from "@/components/AnimatedPressable";
import { SpringPressable } from "@/components/SpringPressable";
import { CoinIcon } from "@/components/CoinIcon";
import { ShieldIcon } from "@/components/ShieldIcon";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { STREAK_MILESTONES, StreakMilestone } from "../data/streakMilestones";
import { useTranslation } from "react-i18next";

interface MilestonesTimelineProps {
    currentStreak: number;
    bestStreak: number;
    reachedCount: number;
    claimedIds: Set<string>;
    claimingId: string | null;
    nextMilestoneId: string | null;
    onClaim: (milestone: StreakMilestone) => void;
}

function RewardPreview({
    milestone,
    isReached,
}: {
    milestone: StreakMilestone;
    isReached: boolean;
}) {
    const { colors } = useTheme();

    if (milestone.type === "coins") {
        return (
            <View style={{ opacity: isReached ? 1 : 0.45 }}>
                <CoinIcon size={22} />
            </View>
        );
    }

    if (milestone.type === "shield") {
        return (
            <ShieldIcon
                size={22}
                color={isReached ? colors.accent : colors.textMuted}
            />
        );
    }

    return (
        <Ionicons
            name="sparkles-outline"
            size={22}
            color={isReached ? colors.accent : colors.textMuted}
        />
    );
}

export function MilestonesTimeline({
    currentStreak,
    bestStreak,
    reachedCount,
    claimedIds,
    claimingId,
    nextMilestoneId,
    onClaim,
}: MilestonesTimelineProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    const openAnimationPreview = (itemId: string) => {
        router.push({
            pathname: "/shop",
            params: { previewId: itemId },
        });
    };

    const getLocalizedMilestoneText = (milestone: StreakMilestone) => {
        if (milestone.type === "coins") {
            return {
                title: t("streak.milestones.coinsTitle", {
                    amount: milestone.amount.toLocaleString(),
                    defaultValue: milestone.title,
                }),
                subtitle: milestone.days === 365
                    ? t("streak.milestones.yearCoinsSubtitle", { defaultValue: milestone.subtitle })
                    : t("streak.milestones.coinsSubtitle", { defaultValue: milestone.subtitle }),
            };
        }
        if (milestone.type === "shield") {
            return {
                title: t("streak.milestones.shieldTitle", { defaultValue: milestone.title }),
                subtitle: t("streak.milestones.shieldSubtitle", { defaultValue: milestone.subtitle }),
            };
        }
        return {
            title: t(`shop.items.${milestone.itemId}.name`, { defaultValue: milestone.title }),
            subtitle: t("streak.milestones.animationSubtitle", { defaultValue: milestone.subtitle }),
        };
    };

    return (
        <View className="mb-6">
            <View className="flex-row justify-between items-center mb-2.5 px-2">
                <Text className="text-accent font-bold text-[13px]">
                    {t("streak.milestones.title")}
                </Text>
                <Text className="text-textSecondary text-xs font-medium">
                    {t("streak.milestones.reachedCount", {
                        reached: reachedCount,
                        total: STREAK_MILESTONES.length,
                    })}
                </Text>
            </View>

            <View className="bg-surfaceElevated rounded-3xl p-5">
                {STREAK_MILESTONES.map((milestone, index) => {
                    const isLast = index === STREAK_MILESTONES.length - 1;
                    const isReached = bestStreak >= milestone.days;
                    const isClaimed = claimedIds.has(milestone.id);
                    const isNext = milestone.id === nextMilestoneId;
                    const daysLeft = Math.max(0, milestone.days - currentStreak);
                    const progressPct = Math.min(100, Math.round((currentStreak / milestone.days) * 100));
                    const { title: milestoneTitle, subtitle: milestoneSubtitle } = getLocalizedMilestoneText(milestone);

                    const isAnimation = milestone.type === "animation";

                    const previewBoxStyle = {
                        borderWidth: (milestone.type === "shield" || isAnimation) && isReached ? 1.5 : 0,
                        borderColor:
                            (milestone.type === "shield" || isAnimation) && isReached
                                ? colors.accent
                                : "transparent",
                        backgroundColor: colors.surface,
                    };

                    return (
                        <View key={milestone.id} className="flex-row items-stretch">
                            {/* Left Timeline Node & Line */}
                            <View className="items-center mr-3.5">
                                <View
                                    className="w-14 h-14 rounded-2xl overflow-hidden"
                                    style={{
                                        backgroundColor: isReached ? colors.accent : colors.surface,
                                    }}
                                >
                                    <View
                                        className="py-1 items-center justify-center"
                                        style={{
                                            backgroundColor: isReached ? "rgba(0, 0, 0, 0.1)" : colors.border + "59",
                                        }}
                                    >
                                        <Text
                                            className="text-[11px] font-bold leading-none tabular-nums"
                                            style={{
                                                color: isReached ? colors.accentForeground : colors.textSecondary,
                                            }}
                                        >
                                            {t("streak.milestones.dayBadge", { days: milestone.days })}
                                        </Text>
                                    </View>
                                    <View className="flex-1 items-center justify-center">
                                        <Ionicons
                                            name={isReached ? "checkmark" : "lock-closed-outline"}
                                            size={15}
                                            color={isReached ? colors.accentForeground : colors.textMuted}
                                        />
                                    </View>
                                </View>

                                {!isLast && (
                                    <View
                                        className="w-[1.5px] flex-1 min-h-[24px] my-1.5"
                                        style={{
                                            backgroundColor: isReached ? colors.accent : colors.border,
                                        }}
                                    />
                                )}
                            </View>

                            {/* Middle Content */}
                            <View className={`flex-1 flex-row items-start justify-between ${isLast ? "pb-2" : "pb-6"}`}>
                                <View className="flex-1 pr-3.5 min-h-[56px]">
                                    <Text
                                        className={`font-bold text-base leading-5 ${isReached ? "text-text" : "text-textSecondary"
                                            }`}
                                    >
                                        {milestoneTitle}
                                    </Text>

                                    <Text className="text-textSecondary text-xs leading-4 mt-1">
                                        {milestoneSubtitle}
                                    </Text>

                                    {isAnimation ? (
                                        <View className="mt-2.5">
                                            {isReached && !isClaimed ? (
                                                <View className="flex-row flex-wrap items-center gap-2">
                                                    <SpringPressable
                                                        animation="pill"
                                                        baseRadius={16}
                                                        pressedRadius={8}
                                                        onPress={() => onClaim(milestone)}
                                                        disabled={claimingId === milestone.id}
                                                        hapticMode="medium"
                                                        hitSlop={8}
                                                        className="px-4 py-1.5 rounded-full"
                                                        style={{ backgroundColor: colors.accent }}
                                                    >
                                                        <Text
                                                            className="text-xs font-bold"
                                                            style={{ color: colors.accentForeground }}
                                                        >
                                                            {claimingId === milestone.id ? t("streak.milestones.claiming") : t("streak.milestones.claim")}
                                                        </Text>
                                                    </SpringPressable>
                                                    <AnimatedPressable
                                                        onPress={() => openAnimationPreview(milestone.itemId)}
                                                        hapticMode="light"
                                                        scaleTo={0.95}
                                                        hitSlop={8}
                                                        className="px-3.5 py-1.5 rounded-full bg-surface"
                                                    >
                                                        <Text className="text-xs font-semibold text-textSecondary">
                                                            {t("streak.milestones.preview")}
                                                        </Text>
                                                    </AnimatedPressable>
                                                </View>
                                            ) : isReached && isClaimed ? (
                                                <View className="flex-row flex-wrap items-center gap-x-3 gap-y-2">
                                                    <Text
                                                        className="text-xs font-bold"
                                                        style={{ color: colors.accent }}
                                                    >
                                                        {t("streak.milestones.claimed")}
                                                    </Text>
                                                    <AnimatedPressable
                                                        onPress={() => openAnimationPreview(milestone.itemId)}
                                                        hapticMode="light"
                                                        scaleTo={0.95}
                                                        hitSlop={8}
                                                        className="px-3.5 py-1.5 rounded-full bg-surface"
                                                    >
                                                        <Text className="text-xs font-semibold text-textSecondary">
                                                            {t("streak.milestones.preview")}
                                                        </Text>
                                                    </AnimatedPressable>
                                                </View>
                                            ) : (
                                                <View>
                                                    {isNext && (
                                                        <View className="flex-row items-center mt-0.5 mb-2.5 gap-3">
                                                            <View className="flex-1 h-2 bg-surface rounded-full overflow-hidden">
                                                                <View
                                                                    className="h-full rounded-full"
                                                                    style={{
                                                                        width: `${progressPct}%`,
                                                                        backgroundColor: colors.accent,
                                                                    }}
                                                                />
                                                            </View>
                                                            <Text className="text-textSecondary text-xs font-medium tabular-nums">
                                                                {t("streak.milestones.daysLeft", { count: daysLeft })}
                                                            </Text>
                                                        </View>
                                                    )}
                                                    <View className="flex-row">
                                                        <AnimatedPressable
                                                            onPress={() => openAnimationPreview(milestone.itemId)}
                                                            hapticMode="light"
                                                            scaleTo={0.95}
                                                            hitSlop={8}
                                                            className="flex-row items-center max-w-full shrink px-3.5 py-1.5 rounded-full bg-surface"
                                                        >
                                                            <Ionicons
                                                                name="eye-outline"
                                                                size={12}
                                                                color={colors.textSecondary}
                                                                style={{ marginRight: 5 }}
                                                            />
                                                            <Text className="text-xs font-semibold text-textSecondary shrink">
                                                                {t("streak.milestones.previewInShop")}
                                                            </Text>
                                                        </AnimatedPressable>
                                                    </View>
                                                </View>
                                            )}
                                        </View>
                                    ) : isClaimed ? (
                                        <Text
                                            className="text-xs font-bold mt-1.5 leading-4"
                                            style={{ color: colors.accent }}
                                        >
                                            {t("streak.milestones.claimed")}
                                        </Text>
                                    ) : isReached ? (
                                        <View className="flex-row mt-3">
                                            <SpringPressable
                                                animation="pill"
                                                baseRadius={16}
                                                pressedRadius={8}
                                                onPress={() => onClaim(milestone)}
                                                disabled={claimingId === milestone.id}
                                                hapticMode="medium"
                                                hitSlop={8}
                                                className="px-4 py-1.5 rounded-full"
                                                style={{ backgroundColor: colors.accent }}
                                            >
                                                <Text
                                                    className="text-xs font-bold"
                                                    style={{ color: colors.accentForeground }}
                                                >
                                                    {claimingId === milestone.id ? t("streak.milestones.claiming") : t("streak.milestones.claim")}
                                                </Text>
                                            </SpringPressable>
                                        </View>
                                    ) : isNext ? (
                                        <View className="flex-row items-center mt-3 gap-3">
                                            <View className="flex-1 h-2 bg-surface rounded-full overflow-hidden">
                                                <View
                                                    className="h-full rounded-full"
                                                    style={{
                                                        width: `${progressPct}%`,
                                                        backgroundColor: colors.accent,
                                                    }}
                                                />
                                            </View>
                                            <Text className="text-textSecondary text-xs font-medium tabular-nums">
                                                {t("streak.milestones.daysLeft", { count: daysLeft })}
                                            </Text>
                                        </View>
                                    ) : null}
                                </View>

                                {/* Right Reward Preview Box */}
                                {isAnimation ? (
                                    <AnimatedPressable
                                        onPress={() => openAnimationPreview(milestone.itemId)}
                                        hapticMode="light"
                                        scaleTo={0.94}
                                        className="w-14 h-14 rounded-2xl overflow-hidden items-center justify-center"
                                        style={previewBoxStyle}
                                        accessibilityRole="button"
                                        accessibilityLabel={t("streak.milestones.previewA11y", { title: milestoneTitle })}
                                    >
                                        <RewardPreview milestone={milestone} isReached={isReached} />
                                    </AnimatedPressable>
                                ) : (
                                    <View
                                        className="w-14 h-14 rounded-2xl overflow-hidden items-center justify-center"
                                        style={previewBoxStyle}
                                    >
                                        <RewardPreview milestone={milestone} isReached={isReached} />
                                    </View>
                                )}
                            </View>
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

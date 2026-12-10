import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ShieldIcon } from "@/components/ShieldIcon";
import { useTheme } from "@/contexts/ThemeContext";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface RestoreStreakModalProps {
    visible: boolean;
    onClose: () => void;
    onConfirmRestore: () => void;
    restorableStreak: number;
    streakShields: number;
    restorableUntil: number;
    isCompletedToday: boolean;
    isRestoring: boolean;
}

export function RestoreStreakModal({
    visible,
    onClose,
    onConfirmRestore,
    restorableStreak,
    streakShields,
    restorableUntil,
    isCompletedToday,
    isRestoring,
}: RestoreStreakModalProps) {
    const { colors, activeStyle } = useTheme();
    const insets = useSafeAreaInsets();
    const [now] = useState(() => Date.now());

    const canRestore = restorableStreak > 0 && streakShields > 0;
    const targetStreak = isCompletedToday ? restorableStreak + 1 : restorableStreak;
    const remainingAfterRestore = Math.max(0, streakShields - 1);
    const msRemaining = Math.max(0, restorableUntil - now);
    const daysLeft = restorableUntil > 0 ? Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000))) : 0;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View className="flex-1 justify-end">
                <View style={{ backgroundColor: colors.scrim }} className="absolute inset-0" />
                <Pressable
                    className="flex-1"
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel="Close modal"
                />

                <View
                    className="bg-surfaceElevated rounded-t-[28px] border-t border-border px-6 pt-3 items-center"
                    style={[{ paddingBottom: Math.max(insets.bottom + 12, 24) }, activeStyle]}
                >
                    <View
                        className="w-9 h-1 rounded-full self-center mb-5"
                        style={{ backgroundColor: colors.textMuted, opacity: 0.6 }}
                    />

                    <View
                        className="w-14 h-14 rounded-full items-center justify-center self-center mb-5"
                        style={{ backgroundColor: colors.accentMuted }}
                    >
                        <ShieldIcon size={24} color={colors.accent} />
                    </View>

                    <Text className="text-text text-xl font-bold tracking-tight text-center mb-2.5">
                        {canRestore ? `Restore your ${targetStreak} day streak?` : "Streak shield"}
                    </Text>

                    <Text className="text-textSecondary text-sm leading-5 text-center mb-7">
                        {canRestore
                            ? `This uses 1 of your ${streakShields} ${streakShields === 1 ? "shield" : "shields"}, so you will have ${remainingAfterRestore} left.${daysLeft > 0 ? `\nYou have ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left to restore it.` : ""}`
                            : `You have ${streakShields} ${streakShields === 1 ? "shield" : "shields"} ready. If you miss a day and break your streak, you can use a shield within 7 days to restore it.`}
                    </Text>

                    {canRestore ? (
                        <View className="flex-row items-center gap-3 w-full">
                            <AnimatedPressable
                                onPress={onClose}
                                disabled={isRestoring}
                                hapticMode="light"
                                scaleTo={0.96}
                                className="flex-1 py-4 rounded-full items-center justify-center border border-border"
                                accessibilityRole="button"
                                accessibilityLabel="Cancel"
                            >
                                <Text className="text-text font-bold text-sm">
                                    Cancel
                                </Text>
                            </AnimatedPressable>

                            <AnimatedPressable
                                onPress={onConfirmRestore}
                                disabled={isRestoring}
                                hapticMode="medium"
                                scaleTo={0.96}
                                className="flex-1 py-4 rounded-full items-center justify-center"
                                style={{ backgroundColor: colors.accent }}
                                accessibilityRole="button"
                                accessibilityLabel={`Restore your ${targetStreak} day streak`}
                            >
                                <Text
                                    className="font-bold text-sm"
                                    style={{ color: colors.accentForeground }}
                                >
                                    {isRestoring ? "Restoring..." : "Restore"}
                                </Text>
                            </AnimatedPressable>
                        </View>
                    ) : (
                        <AnimatedPressable
                            onPress={onClose}
                            hapticMode="light"
                            scaleTo={0.97}
                            className="w-full py-4 rounded-full items-center justify-center"
                            style={{ backgroundColor: colors.accent }}
                            accessibilityRole="button"
                            accessibilityLabel="Got it"
                        >
                            <Text
                                className="font-bold text-sm"
                                style={{ color: colors.accentForeground }}
                            >
                                Got it
                            </Text>
                        </AnimatedPressable>
                    )}
                </View>
            </View>
        </Modal>
    );
}

import { AnimatedPressable } from "@/components/AnimatedPressable";
import { ShieldIcon } from "@/components/ShieldIcon";
import { useTheme } from "@/contexts/ThemeContext";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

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
    const { t } = useTranslation();
    const { colors, activeStyle } = useTheme();
    const insets = useSafeAreaInsets();
    const [now] = useState(() => Date.now());

    const canRestore = restorableStreak > 0 && streakShields > 0;
    const targetStreak = isCompletedToday ? restorableStreak + 1 : restorableStreak;
    const remainingAfterRestore = Math.max(0, streakShields - 1);
    const msRemaining = Math.max(0, restorableUntil - now);
    const daysLeft = restorableUntil > 0 ? Math.max(1, Math.ceil(msRemaining / (24 * 60 * 60 * 1000))) : 0;
    const shieldLabel = t("streak.restoreModal.shield", { count: streakShields });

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
                    accessibilityLabel={t("common.actions.closeModal")}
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
                        {canRestore
                            ? t("streak.restoreModal.restoreTitle", { count: targetStreak })
                            : t("streak.restoreModal.shieldTitle")}
                    </Text>

                    <Text className="text-textSecondary text-sm leading-5 text-center mb-7">
                        {canRestore
                            ? `${t("streak.restoreModal.restoreBody", {
                                total: streakShields,
                                shieldLabel,
                                remaining: remainingAfterRestore,
                            })}${daysLeft > 0 ? t("streak.restoreModal.restoreDeadline", { count: daysLeft }) : ""}`
                            : t("streak.restoreModal.noRestoreBody", {
                                total: streakShields,
                                shieldLabel,
                            })}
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
                                accessibilityLabel={t("common.actions.cancel")}
                            >
                                <Text className="text-text font-bold text-sm">
                                    {t("common.actions.cancel")}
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
                                accessibilityLabel={t("streak.restoreModal.restoreA11y", { count: targetStreak })}
                            >
                                <Text
                                    className="font-bold text-sm"
                                    style={{ color: colors.accentForeground }}
                                >
                                    {isRestoring ? t("streak.restoreModal.restoring") : t("common.actions.restore")}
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
                            accessibilityLabel={t("common.actions.gotIt")}
                        >
                            <Text
                                className="font-bold text-sm"
                                style={{ color: colors.accentForeground }}
                            >
                                {t("common.actions.gotIt")}
                            </Text>
                        </AnimatedPressable>
                    )}
                </View>
            </View>
        </Modal>
    );
}

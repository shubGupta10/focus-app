import { AnimatedPressable } from "@/components/AnimatedPressable";
import { SpringPressable } from "@/components/SpringPressable";
import { ShieldIcon } from "@/components/ShieldIcon";
import { useTheme } from "@/contexts/ThemeContext";
import { BlurView } from "expo-blur";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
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
    const { colors, activeStyle, isDarkMode } = useTheme();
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
                <BlurView
                    intensity={isDarkMode ? 25 : 45}
                    tint={isDarkMode ? "dark" : "light"}
                    style={StyleSheet.absoluteFill}
                />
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
                                className="flex-1 py-4 rounded-full items-center justify-center bg-surface"
                                accessibilityRole="button"
                                accessibilityLabel={t("common.actions.cancel")}
                            >
                                <Text className="text-text font-bold text-[15px]">
                                    {t("common.actions.cancel")}
                                </Text>
                            </AnimatedPressable>

                            <SpringPressable
                                animation="pill"
                                onPress={onConfirmRestore}
                                disabled={isRestoring}
                                hapticMode="medium"
                                className="flex-1 py-4 rounded-full items-center justify-center"
                                style={{ backgroundColor: colors.accent }}
                                accessibilityRole="button"
                                accessibilityLabel={t("streak.restoreModal.restoreA11y", { count: targetStreak })}
                            >
                                <Text
                                    className="font-bold text-[15px]"
                                    style={{ color: colors.accentForeground }}
                                >
                                    {isRestoring ? t("streak.restoreModal.restoring") : t("common.actions.restore")}
                                </Text>
                            </SpringPressable>
                        </View>
                    ) : (
                        <SpringPressable
                            animation="pill"
                            onPress={onClose}
                            hapticMode="light"
                            className="w-full py-4 rounded-full items-center justify-center"
                            style={{ backgroundColor: colors.accent }}
                            accessibilityRole="button"
                            accessibilityLabel={t("common.actions.gotIt")}
                        >
                            <Text
                                className="font-bold text-base"
                                style={{ color: colors.accentForeground }}
                            >
                                {t("common.actions.gotIt")}
                            </Text>
                        </SpringPressable>
                    )}
                </View>
            </View>
        </Modal>
    );
}

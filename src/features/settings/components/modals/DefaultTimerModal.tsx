import { AnimatedPressable } from "@/components/AnimatedPressable";
import { Material3Switch } from "@/components/Material3Switch";
import { SpringPressable } from "@/components/SpringPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

interface DefaultTimerModalProps {
    visible: boolean;
    onClose: () => void;
    currentMinutes: number;
    onSelect: (minutes: number, isStrict?: boolean) => void;
    mode?: "default" | "tile";
    defaultTimerMinutes?: number;
    isSessionActive?: boolean;
    currentStrict?: boolean;
}

const PRESET_OPTIONS = [5, 15, 25, 30, 45, 60, 90, 120];

export function DefaultTimerModal({
    visible,
    onClose,
    currentMinutes,
    onSelect,
    mode = "default",
    defaultTimerMinutes = 25,
    isSessionActive = false,
    currentStrict = false,
}: DefaultTimerModalProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode, activeStyle } = useTheme();
    const [draftMinutes, setDraftMinutes] = useState<number | null>(null);
    const [draftStrict, setDraftStrict] = useState<boolean | null>(null);
    const tempMinutes = draftMinutes ?? currentMinutes;
    const tempStrict = draftStrict ?? currentStrict;
    const insets = useSafeAreaInsets();

    if (!visible) return null;

    const handleClose = () => {
        setDraftMinutes(null);
        setDraftStrict(null);
        onClose();
    };

    const resolvedDefault = defaultTimerMinutes > 0 ? defaultTimerMinutes : 25;
    const isTileMode = mode === "tile";
    const isInheritedStopwatch = isTileMode && defaultTimerMinutes === -1;
    const isEffectiveStopwatch =
        tempMinutes === -1 || (isTileMode && tempMinutes === 0 && defaultTimerMinutes === -1);

    const handleSave = () => {
        onSelect(tempMinutes, isEffectiveStopwatch ? false : tempStrict);
        setDraftMinutes(null);
        setDraftStrict(null);
        onClose();
    };

    return (
        <Modal transparent animationType="slide" visible={visible} onRequestClose={handleClose}>
            <View className="flex-1 justify-end">
                <BlurView
                    intensity={isDarkMode ? 25 : 45}
                    tint={isDarkMode ? "dark" : "light"}
                    style={StyleSheet.absoluteFill}
                />
                <View style={{ backgroundColor: colors.scrim }} className="absolute inset-0" />
                <Pressable
                    style={{ flex: 1 }}
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel={t("common.actions.closeModal")}
                />
                <View
                    className="bg-surfaceElevated rounded-t-[32px] border-t border-border px-6 pt-3 max-h-[88%]"
                    style={[{ paddingBottom: Math.max(insets.bottom + 16, 24) }, activeStyle]}
                >
                    <View className="w-10 h-1 bg-border rounded-full self-center mb-5" />

                    <View className={`flex-row justify-between items-center ${isTileMode ? "mb-2" : "mb-6"}`}>
                        <Text className="text-text text-xl font-black tracking-tight">
                            {isTileMode
                                ? t("settings.session.tileModal.title", { defaultValue: "Quick Tile Duration" })
                                : t("settings.session.modal.title")}
                        </Text>
                        <AnimatedPressable
                            className="w-9 h-9 rounded-full bg-surface items-center justify-center"
                            hapticMode="light"
                            scaleTo={0.88}
                            hitSlop={12}
                            onPress={handleClose}
                            accessibilityRole="button"
                            accessibilityLabel={t("common.actions.close")}
                        >
                            <Ionicons name="close" size={18} color={colors.text} />
                        </AnimatedPressable>
                    </View>

                    <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
                        {isTileMode ? (
                            <>
                                <Text className="text-textSecondary text-sm mb-4">
                                    {t("settings.session.tileModal.subtitle", {
                                        defaultValue: "Used when you tap the Lockout Quick Settings tile.",
                                    })}
                                </Text>

                                {isSessionActive && (
                                    <View className="bg-surface rounded-2xl px-3.5 py-2.5 mb-4">
                                        <Text className="text-textSecondary text-xs font-semibold">
                                            {t("settings.session.tileModal.activeNote", {
                                                defaultValue: "Applies to your next session.",
                                            })}
                                        </Text>
                                    </View>
                                )}

                                <SpringPressable
                                    animation="card"
                                    baseRadius={16}
                                    pressedRadius={12}
                                    onPress={() => setDraftMinutes(0)}
                                    hapticMode="light"
                                    className={`w-full py-3.5 px-4 rounded-2xl flex-row items-center justify-between mb-3 ${
                                        tempMinutes === 0
                                            ? "bg-accent"
                                            : "bg-surface"
                                    }`}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: tempMinutes === 0 }}
                                >
                                    <Text
                                        className={`font-bold text-base ${
                                            tempMinutes === 0 ? "text-accentForeground" : "text-text"
                                        }`}
                                    >
                                        {isInheritedStopwatch
                                            ? t("settings.session.tileModal.defaultStopwatchOption", {
                                                defaultValue: "Default (Stopwatch)",
                                            })
                                            : t("settings.session.tileModal.defaultOption", {
                                                minutes: resolvedDefault,
                                                defaultValue: `Default (${resolvedDefault}m)`,
                                            })}
                                    </Text>
                                    {tempMinutes === 0 && (
                                        <Ionicons name="checkmark-circle" size={20} color={colors.accentForeground} />
                                    )}
                                </SpringPressable>
                            </>
                        ) : (
                            <Text className="text-accent font-bold text-[13px] mb-2.5 ml-1">
                                {t("settings.session.modal.selectDefault")}
                            </Text>
                        )}

                        <View className={`flex-row flex-wrap gap-2.5 ${isTileMode ? "mb-3" : "mb-6"}`}>
                            {PRESET_OPTIONS.map((m) => {
                                const isSelected = tempMinutes === m;
                                return (
                                    <SpringPressable
                                        key={m}
                                        animation="tile"
                                        onPress={() => setDraftMinutes(m)}
                                        hapticMode="light"
                                        className={`flex-1 min-w-[21%] h-14 rounded-2xl items-center justify-center ${isSelected
                                            ? "bg-accent"
                                            : "bg-surface"
                                            }`}
                                        accessibilityRole="button"
                                        accessibilityLabel={t("common.time.minutes", { count: m })}
                                        accessibilityState={{ selected: isSelected }}
                                    >
                                        <Text
                                            className={`font-black text-lg ${isSelected
                                                ? "text-accentForeground"
                                                : "text-textSecondary"
                                                }`}
                                        >
                                            {t("common.time.minuteShort", { count: m })}
                                        </Text>
                                    </SpringPressable>
                                );
                            })}
                        </View>

                        {isTileMode && (
                            <>
                                <SpringPressable
                                    animation="card"
                                    baseRadius={16}
                                    pressedRadius={12}
                                    onPress={() => setDraftMinutes(-1)}
                                    hapticMode="light"
                                    className={`w-full py-3.5 px-4 rounded-2xl flex-row items-center justify-between mb-3 ${
                                        tempMinutes === -1
                                            ? "bg-accent"
                                            : "bg-surface"
                                    }`}
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: tempMinutes === -1 }}
                                >
                                    <Text
                                        className={`font-bold text-base ${
                                            tempMinutes === -1 ? "text-accentForeground" : "text-text"
                                        }`}
                                    >
                                        {t("settings.session.tileModal.stopwatchOption", {
                                            defaultValue: "Stopwatch",
                                        })}
                                    </Text>
                                    {tempMinutes === -1 && (
                                        <Ionicons name="checkmark-circle" size={20} color={colors.accentForeground} />
                                    )}
                                </SpringPressable>

                                <View
                                    className={`bg-surface rounded-2xl p-3.5 mb-6 flex-row items-center justify-between ${
                                        isEffectiveStopwatch ? "opacity-40" : ""
                                    }`}
                                >
                                    <View className="flex-row items-center flex-1 mr-3">
                                        <View
                                            className={`w-9 h-9 rounded-xl items-center justify-center mr-3 ${
                                                tempStrict && !isEffectiveStopwatch
                                                    ? "bg-accentMuted"
                                                    : "bg-surfaceElevated"
                                            }`}
                                        >
                                            <Ionicons
                                                name={
                                                    tempStrict && !isEffectiveStopwatch
                                                        ? "shield-checkmark"
                                                        : "shield-outline"
                                                }
                                                size={18}
                                                color={
                                                    tempStrict && !isEffectiveStopwatch
                                                        ? colors.accent
                                                        : colors.textSecondary
                                                }
                                            />
                                        </View>
                                        <View className="flex-1">
                                            <View className="flex-row items-center flex-wrap gap-1.5">
                                                <Text className="text-text font-bold text-sm">
                                                    {t("home.timerModal.strictModeTitle")}
                                                </Text>
                                                <View className="bg-accentMuted px-1.5 py-0.5 rounded">
                                                    <Text className="text-accent text-[10px] font-bold">
                                                        {t("home.timerModal.strictBonusBadge")}
                                                    </Text>
                                                </View>
                                            </View>
                                            <Text className="text-textSecondary text-xs mt-0.5">
                                                {isEffectiveStopwatch
                                                    ? t("home.timerModal.strictRequiresTimed")
                                                    : t("home.timerModal.strictCannotEndEarly")}
                                            </Text>
                                        </View>
                                    </View>

                                    <Material3Switch
                                        value={isEffectiveStopwatch ? false : tempStrict}
                                        onValueChange={(val) => {
                                            if (isEffectiveStopwatch) return;
                                            setDraftStrict(val);
                                        }}
                                        disabled={isEffectiveStopwatch}
                                    />
                                </View>
                            </>
                        )}
                    </ScrollView>

                    <SpringPressable
                        animation="pill"
                        onPress={handleSave}
                        hapticMode="medium"
                        className="w-full py-4 rounded-full bg-accent items-center justify-center"
                    >
                        <Text className="text-accentForeground font-bold text-base">
                            {isTileMode
                                ? t("settings.session.tileModal.saveButton", {
                                    defaultValue: "Save Tile Timer",
                                })
                                : t("settings.session.modal.saveButton")}
                        </Text>
                    </SpringPressable>
                </View>
            </View>
        </Modal>
    );
}
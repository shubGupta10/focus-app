import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

interface TakeBreakModelProps {
    visible: boolean;
    onClose: () => void;
    onStartBreak: (durationMinutes: number) => void;
    availablePresets?: number[];
}

export function TakeBreakModal({ visible, onClose, onStartBreak, availablePresets }: TakeBreakModelProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode, activeStyle } = useTheme();
    const presets = availablePresets && availablePresets.length > 0 ? availablePresets : [];
    const [pickedMinutes, setPickedMinutes] = useState<number | null>(null);
    const selectedMinutes =
        pickedMinutes !== null && presets.includes(pickedMinutes)
            ? pickedMinutes
            : (presets[0] ?? 5);
    const insets = useSafeAreaInsets();

    if (!visible || presets.length === 0) return null;

    const handleClose = () => {
        setPickedMinutes(null);
        onClose();
    };

    const handleConfirm = () => {
        onStartBreak(selectedMinutes);
        setPickedMinutes(null);
        onClose();
    };


    return (
        <Modal transparent animationType="slide" visible={visible} onRequestClose={handleClose}>
            <BlurView
                intensity={isDarkMode ? 25 : 45}
                tint={isDarkMode ? "dark" : "light"}
                style={{
                    flex: 1,
                    justifyContent: "flex-end",
                    backgroundColor: colors.scrim,
                }}
            >
                <Pressable
                    style={{ flex: 1 }}
                    onPress={handleClose}
                    accessibilityRole="button"
                    accessibilityLabel={t("common.actions.closeModal")}
                />
                <View className="bg-surfaceElevated rounded-t-[32px] border-t border-border px-6 pt-3"
                    style={[{ paddingBottom: Math.max(insets.bottom + 16, 24) }, activeStyle]}
                >
                    <View className="w-10 h-1 bg-border rounded-full self-center mb-5" />

                    <View className="flex-row justify-between items-center mb-4">
                        <View className="flex-row items-center flex-1 mr-3">
                            <View className="w-9 h-9 rounded-xl bg-accentMuted items-center justify-center mr-3">
                                <Ionicons name="cafe-outline" size={18} color={colors.accent} />
                            </View>
                            <Text className="text-text text-xl font-black tracking-tight">
                                {t("home.breakModal.title")}
                            </Text>
                        </View>

                        <AnimatedPressable
                            className="w-10 h-10 rounded-full bg-surface items-center justify-center border border-border"
                            hapticMode="light"
                            scaleTo={0.88}
                            hitSlop={12}
                            onPress={handleClose}
                            accessibilityRole="button"
                            accessibilityLabel={t("common.actions.close")}
                        >
                            <Ionicons name="close" size={20} color={colors.textSecondary} />
                        </AnimatedPressable>
                    </View>

                    <Text className="text-textSecondary text-sm leading-5 mb-5">
                        {t("home.breakModal.description")}
                    </Text>

                    <Text className="text-textSecondary font-bold text-xs uppercase tracking-wider mb-3">
                        {t("home.breakModal.durationLabel")}
                    </Text>

                    <View className="flex-row gap-2.5 mb-6">
                        {presets.map((m) => {
                            const isSelected = selectedMinutes === m;
                            return (
                                <AnimatedPressable
                                    key={m}
                                    onPress={() => setPickedMinutes(m)}
                                    hapticMode="light"
                                    scaleTo={0.92}
                                    className={`flex-1 h-14 rounded-2xl items-center justify-center border ${isSelected
                                        ? "bg-accent border-accent"
                                        : "bg-surface border-border"
                                        }`}
                                >
                                    <Text
                                        className={`font-black text-lg ${isSelected
                                            ? "text-accentForeground"
                                            : "text-textSecondary"
                                            }`}
                                    >
                                        {t("common.time.minuteShort", { count: m })}
                                    </Text>
                                </AnimatedPressable>
                            );
                        })}
                    </View>

                    <AnimatedPressable
                        onPress={handleConfirm}
                        hapticMode="medium"
                        scaleTo={0.97}
                        className="w-full py-4 rounded-2xl bg-accent items-center justify-center shadow-sm"
                        style={{ elevation: 2 }}
                    >
                        <Text className="text-accentForeground font-black text-base">
                            {t("home.breakModal.startButton", { minutes: selectedMinutes })}
                        </Text>
                    </AnimatedPressable>
                </View>
            </BlurView>
        </Modal>
    )
}
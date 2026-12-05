import { AnimatedPressable } from "@/components/AnimatedPressable";
import { CoinIcon } from "@/components/CoinIcon";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { Modal, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface SessionResultModalProps {
    visible: boolean;
    onClose: () => void;
    result: {
        type: "completed" | "canceled";
        coins: number;
        durationSeconds: number;
        isStrict?: boolean;
    } | null;
}

export function SessionResultModal({ visible, onClose, result }: SessionResultModalProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode } = useTheme();
    if (!result) return null;

    const isSuccess = result.type === "completed";
    const minutes = Math.floor(result.durationSeconds / 60);

    return (
        <Modal transparent animationType="fade" visible={visible} onRequestClose={onClose}>
            <BlurView
                intensity={isDarkMode ? 30 : 45}
                tint={isDarkMode ? "dark" : "light"}
                className="absolute inset-0"
            />
            <View style={{ backgroundColor: colors.scrim }} className="absolute inset-0" />

            <View className="flex-1 justify-center items-center px-6">
                <View
                    className="w-full max-w-sm bg-surfaceElevated border border-border rounded-[28px] p-8 items-center"
                    style={{
                        elevation: 6,
                        shadowColor: "#000",
                        shadowOffset: { width: 0, height: 8 },
                        shadowOpacity: 0.12,
                        shadowRadius: 16,
                    }}
                >

                    <View className="w-20 h-20 rounded-[24px] items-center justify-center mb-6 bg-surface">
                        <Ionicons
                            name={isSuccess ? "checkmark-circle" : "stop-circle-outline"}
                            size={44}
                            color={isSuccess ? colors.accent : colors.textSecondary}
                        />
                    </View>

                    <Text className="text-text text-2xl font-black tracking-tight text-center mb-3">
                        {isSuccess ? t("home.resultModal.completedTitle") : t("home.resultModal.canceledTitle")}
                    </Text>

                    <Text className="text-textSecondary text-center leading-5 text-base px-2 font-medium mb-6">
                        {isSuccess
                            ? t("home.resultModal.completedBody", { count: minutes })
                            : t("home.resultModal.canceledBody", { count: minutes })}
                    </Text>

                    {isSuccess && result.coins > 0 && (
                        <View className="bg-surface rounded-2xl py-4 px-6 w-full items-center mb-2">
                            <Text className="text-textSecondary text-[10px] font-bold uppercase tracking-wider mb-1">
                                {t("home.resultModal.rewardEarned")}
                            </Text>
                            <View className="flex-row items-center justify-center">
                                <CoinIcon size={26} />
                                <Text className="text-accent text-4xl font-black tracking-tighter ml-2">+{result.coins}</Text>
                            </View>
                            {result.isStrict && (
                                <View className="flex-row items-center mt-2">
                                    <Ionicons name="shield-checkmark" size={12} color={colors.accent} style={{ marginRight: 4 }} />
                                    <Text className="text-accent text-[10px] font-bold uppercase tracking-wider">
                                        {t("home.resultModal.strictBonus")}
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}

                    {/* M3 Filled Button */}
                    <AnimatedPressable
                        onPress={onClose}
                        hapticMode="light"
                        scaleTo={0.97}
                        className="w-full rounded-full py-4 items-center justify-center bg-accent mt-4"
                        accessibilityRole="button"
                        accessibilityLabel={isSuccess ? t("common.actions.continue") : t("common.actions.dismiss")}
                    >
                        <Text className="font-bold text-base uppercase tracking-wider text-accentForeground">
                            {isSuccess ? t("home.resultModal.continue") : t("home.resultModal.dismiss")}
                        </Text>
                    </AnimatedPressable>
                </View>
            </View>
        </Modal>
    );
}

import { useSettings } from "@/hooks/useSettings";
import { useStrictMode } from "@/hooks/useStrictMode";
import Ionicons from "@expo/vector-icons/Ionicons";
import { BlurView } from "expo-blur";
import { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, Text, Vibration, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Material3Switch } from "../../../../components/Material3Switch";
import { useTheme } from "../../../../contexts/ThemeContext";
import { InfoSheet } from "@/components/InfoSheet";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useAppStore } from "@/store/useAppStore";
import { useTranslation } from "react-i18next";

interface TimerSelectionModalProps {
    visible: boolean
    onClose: () => void;
    onStartSession: (durationMinutes: number, isStrict: boolean) => void;
}


const PRESET_TIMES = [5, 15, 25, 30, 45, 60, 90, 120];

export default function TimerSelectionModal({ visible, onClose, onStartSession }: TimerSelectionModalProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode, activeStyle } = useTheme();
    const { skipsRemaining, resetCountdownText, refreshStrictMode } = useStrictMode();
    const { getSetting } = useSettings();
    const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
    const [isStrict, setIsStrict] = useState<boolean>(false);
    const insets = useSafeAreaInsets();


    useEffect(() => {
        if (visible) {
            refreshStrictMode();

            getSetting("default_timer").then(val => {
                if (val !== null) {
                    setSelectedMinutes(parseInt(val, 10));
                }
            })
        }
    }, [visible, refreshStrictMode, getSetting]);

    if (!visible) return null;

    const hasSkipAvailable = skipsRemaining > 0;

    return (
        <Modal transparent animationType="slide" visible={visible} onRequestClose={onClose}>
            <BlurView
                intensity={isDarkMode ? 25 : 45}
                tint={isDarkMode ? "dark" : "light"}
                style={{
                    flex: 1,
                    justifyContent: 'flex-end',
                    backgroundColor: colors.scrim,
                }}
            >
                <Pressable
                    style={{ flex: 1 }}
                    onPress={onClose}
                    accessibilityRole="button"
                    accessibilityLabel={t("common.actions.closeModal")}
                />
                <View className="bg-surfaceElevated rounded-t-[32px] border-t border-border px-6 pt-3" style={[{ paddingBottom: Math.max(insets.bottom + 12, 24) }, activeStyle]}>
                    {/* M3 Bottom Sheet Drag Handle */}
                    <View className="w-10 h-1 bg-border rounded-full self-center mb-5" />

                    <View className="flex-row justify-between items-center mb-6">
                        <View className="flex-row items-center gap-3">
                            <Text className="text-text text-xl font-black tracking-tight">{t("home.timerModal.title")}</Text>
                            <InfoSheet
                                title={t("home.timerModal.infoTitle")}
                                description={t("home.timerModal.infoDescription")}
                            />
                        </View>

                        <AnimatedPressable
                            className="w-10 h-10 rounded-full bg-surface items-center justify-center"
                            hapticMode="light"
                            scaleTo={0.88}
                            onPress={onClose}
                            hitSlop={12}
                            accessibilityRole="button"
                            accessibilityLabel={t("common.actions.closeModal")}
                        >
                            <Ionicons name="close" size={20} color={colors.textSecondary} />
                        </AnimatedPressable>
                    </View>


                    <View className="mb-6">
                        <Text className="text-textSecondary font-bold mb-2.5 tracking-wider text-xs uppercase">{t("home.timerModal.noTimerSection")}</Text>
                        <Pressable
                            onPress={() => {
                                if (useAppStore.getState().hapticsEnabled) {
                                    try { Vibration.vibrate(8); } catch { }
                                }
                                setSelectedMinutes(-1);
                            }}
                            className={`rounded-2xl p-4 active:opacity-80 flex-row items-center justify-between ${selectedMinutes === -1
                                ? "bg-accent"
                                : "bg-surface"
                                }`}
                            accessibilityRole="button"
                            accessibilityLabel={t("home.timerModal.stopwatchA11y")}
                            accessibilityState={{ selected: selectedMinutes === -1 }}
                        >
                            <View className="flex-1 mr-3">
                                <Text className={`font-black text-lg mb-0.5 ${selectedMinutes === -1 ? "text-accentForeground" : "text-text"
                                    }`}>
                                    {t("home.timerModal.stopwatchTitle")}
                                </Text>
                                <Text
                                    className={`text-sm font-medium ${selectedMinutes === -1 ? "text-accentForeground" : "text-textSecondary"
                                        }`}
                                    style={selectedMinutes === -1 ? { opacity: 0.8 } : undefined}
                                >
                                    {t("home.timerModal.stopwatchSubtitle")}
                                </Text>
                            </View>
                            <Ionicons
                                name="stopwatch-outline"
                                size={30}
                                color={selectedMinutes === -1 ? colors.accentForeground : colors.accent}
                            />
                        </Pressable>
                    </View>

                    <Text className="text-textSecondary font-bold mb-2.5 tracking-wider text-xs uppercase">{t("home.timerModal.timedFocusSection")}</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        className="mb-6"
                        contentContainerStyle={{ paddingRight: 20 }}
                    >
                        {PRESET_TIMES.map((mins) => {
                            const isSelected = selectedMinutes === mins;
                            return (
                                <Pressable
                                    key={mins}
                                    onPress={() => {
                                        if (useAppStore.getState().hapticsEnabled) {
                                            try { Vibration.vibrate(8); } catch { }
                                        }
                                        setSelectedMinutes(mins);
                                    }}
                                    className={`mr-3 rounded-2xl px-5 py-3.5 ${isSelected
                                        ? "bg-accent"
                                        : "bg-surface active:opacity-80"
                                        }`}
                                    accessibilityRole="button"
                                    accessibilityLabel={t("common.time.minutes", { count: mins })}
                                    accessibilityState={{ selected: isSelected }}
                                >
                                    <Text className={`font-black text-lg ${isSelected ? "text-accentForeground" : "text-textSecondary"}`}>
                                        {t("common.time.minuteShort", { count: mins })}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>

                    <View className={`bg-surface rounded-2xl p-4 mb-6 ${selectedMinutes === -1 ? "opacity-40" : ""
                        }`}>
                        <View className="flex-row items-center justify-between">
                            <View className="flex-row items-center flex-1 mr-3">
                                <View className={`w-10 h-10 rounded-xl items-center justify-center mr-3 ${isStrict && selectedMinutes !== -1 ? 'bg-accentMuted' : 'border border-border'
                                    }`}>
                                    <Ionicons
                                        name={isStrict && selectedMinutes !== -1 ? "shield-checkmark" : "shield-outline"}
                                        size={20}
                                        color={isStrict && selectedMinutes !== -1 ? colors.accent : colors.textSecondary}
                                    />
                                </View>
                                <View className="flex-1">
                                    <View className="flex-row items-center">
                                        <Text className="text-text font-bold text-base mr-2">{t("home.timerModal.strictModeTitle")}</Text>
                                        <View className="bg-accentMuted px-2 py-0.5 rounded-md">
                                            <Text className="text-accent text-[10px] font-bold tracking-wider uppercase">{t("home.timerModal.strictBonusBadge")}</Text>
                                        </View>
                                    </View>
                                    <Text className="text-textSecondary text-xs font-medium mt-0.5">
                                        {selectedMinutes === -1
                                            ? t("home.timerModal.strictRequiresTimed")
                                            : t("home.timerModal.strictCannotEndEarly")}
                                    </Text>
                                </View>
                            </View>

                            <Material3Switch
                                value={selectedMinutes === -1 ? false : isStrict}
                                onValueChange={(val) => {
                                    if (selectedMinutes === -1) return;
                                    if (useAppStore.getState().hapticsEnabled) {
                                        try {
                                            Vibration.vibrate(8);
                                        } catch (error) { }
                                    }
                                    setIsStrict(val);
                                }}
                                disabled={selectedMinutes === -1}
                            />
                        </View>

                        {isStrict && selectedMinutes !== -1 && (
                            <View className="mt-3 pt-3 flex-row items-center">
                                <Ionicons
                                    name={hasSkipAvailable ? "checkmark-circle" : "alert-circle"}
                                    size={14}
                                    color={hasSkipAvailable ? colors.success : colors.warning}
                                    style={{ marginRight: 6 }}
                                />
                                <Text className="text-textSecondary text-xs font-medium flex-1">
                                    {hasSkipAvailable
                                        ? t("home.timerModal.skipAvailable", { resetCountdown: resetCountdownText })
                                        : t("home.timerModal.noSkipsLeft", { resetCountdown: resetCountdownText })}
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* M3 Filled Button */}
                    <AnimatedPressable
                        onPress={() => {
                            if (useAppStore.getState().hapticsEnabled) {
                                try { Vibration.vibrate(12); } catch { }
                            }
                            onStartSession(selectedMinutes, selectedMinutes === -1 ? false : isStrict);
                        }}
                        hapticMode="light"
                        scaleTo={0.97}
                        className="w-full bg-accent rounded-full py-4 items-center justify-center flex-row"
                        accessibilityRole="button"
                        accessibilityLabel={
                            selectedMinutes === -1
                                ? t("home.timerModal.startStopwatchA11y")
                                : t("home.timerModal.startTimedA11y", { minutes: selectedMinutes })
                        }
                    >
                        {selectedMinutes !== -1 && isStrict && (
                            <Ionicons
                                name="lock-closed"
                                size={17}
                                color={colors.accentForeground}
                                style={{ marginRight: 8 }}
                            />
                        )}
                        <Text className="text-accentForeground font-bold text-base uppercase tracking-wider">
                            {selectedMinutes === -1
                                ? t("home.timerModal.startStopwatch")
                                : isStrict
                                    ? t("home.timerModal.startStrictTimed", { minutes: selectedMinutes })
                                    : t("home.timerModal.startTimed", { minutes: selectedMinutes })}
                        </Text>
                    </AnimatedPressable>
                </View>
            </BlurView>
        </Modal>
    );
}
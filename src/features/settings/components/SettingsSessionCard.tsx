import { useSettings } from "@/hooks/useSettings";
import { useAppStore } from "@/store/useAppStore";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { AppState, Platform, Text, View } from "react-native";
import { DefaultTimerModal } from "./modals/DefaultTimerModal";
import { useTheme } from "@/contexts/ThemeContext";
import { AnimatedPressable } from "@/components/AnimatedPressable";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useTranslation } from "react-i18next";
import FocusBlocker from "../../../../modules/focus-blocker/src/FocusBlockerModule";

export function SettingsSessionCard() {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const { getSetting, setSetting } = useSettings();
    const isSessionActive = useAppStore((s) => s.isSessionActive);
    const [defaultTimer, setDefaultTimer] = useState(25);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [tilePreset, setTilePreset] = useState<number>(
        () => FocusBlocker.getTileDurationMinutes?.() ?? 0
    );
    const [tileStrict, setTileStrict] = useState<boolean>(
        () => Boolean(FocusBlocker.getTileStrictMode?.())
    );
    const [isTileModalOpen, setIsTileModalOpen] = useState(false);
    const [tileStatus, setTileStatus] = useState<string | null>(null);
    const timerEpoch = useRef(0);

    const syncSessionSettings = useCallback(() => {
        const epoch = timerEpoch.current;
        getSetting("default_timer").then((val) => {
            if (epoch !== timerEpoch.current) return;
            const parsed = val !== null ? parseInt(val, 10) : 25;
            setDefaultTimer(
                Number.isFinite(parsed) && (parsed > 0 || parsed === -1) ? parsed : 25
            );
        });
        const current = FocusBlocker.getTileDurationMinutes?.();
        if (typeof current === "number") {
            setTilePreset(current);
        }
        const currentStrict = FocusBlocker.getTileStrictMode?.();
        if (typeof currentStrict === "boolean") {
            setTileStrict(currentStrict);
        }
    }, [getSetting]);

    useFocusEffect(
        useCallback(() => {
            const frameId = requestAnimationFrame(() => {
                syncSessionSettings();
            });
            return () => cancelAnimationFrame(frameId);
        }, [syncSessionSettings])
    );

    useEffect(() => {
        const sub = AppState.addEventListener("change", (state) => {
            if (state === "active") {
                syncSessionSettings();
            }
        });
        return () => sub.remove();
    }, [syncSessionSettings]);

    const handleTimerSelect = (mins: number) => {
        timerEpoch.current += 1;
        setDefaultTimer(mins);
        setSetting("default_timer", mins.toString());
        useAppStore.getState().setDefaultDurationMinutes(mins);
        FocusBlocker.setDefaultTimerMinutes?.(mins);
    };

    const handleTilePresetSelect = (preset: number, strict?: boolean) => {
        const nextStrict = preset === -1 ? false : Boolean(strict);
        setTilePreset(preset);
        setTileStrict(nextStrict);
        FocusBlocker.setTileDurationMinutes?.(preset);
        FocusBlocker.setTileStrictMode?.(nextStrict);
    };

    const handleAddTile = async () => {
        const result = await FocusBlocker.requestAddTile?.();
        if (result === "added") {
            setTileStatus(t("settings.session.quickTileAdded"));
        } else if (result === "already_added") {
            setTileStatus(t("settings.session.quickTileAlreadyAdded"));
        } else if (result === "failed") {
            setTileStatus(t("settings.session.quickTileFailed"));
        } else {
            setTileStatus(t("settings.session.quickTileUnavailable"));
        }
    };

    const isDefaultStopwatch = defaultTimer === -1;
    const defaultTimerValueLabel = isDefaultStopwatch
        ? t("settings.session.quickTileStopwatch")
        : t("settings.session.defaultTimerValue", { minutes: defaultTimer });
    const defaultTimerA11yLabel = isDefaultStopwatch
        ? `${t("settings.session.defaultTimerTitle")}, ${t("settings.session.quickTileStopwatch")}`
        : t("settings.session.defaultTimerA11y", { minutes: defaultTimer });

    const isEffectiveStopwatch =
        tilePreset === -1 || (tilePreset === 0 && defaultTimer === -1);

    const baseTileValueLabel =
        isEffectiveStopwatch
            ? t("settings.session.quickTileStopwatch")
            : tilePreset === 0
                ? t("settings.session.quickTileDefaultValue", { minutes: defaultTimer })
                : t("settings.session.defaultTimerValue", { minutes: tilePreset });

    const tileValueLabel =
        tileStrict && !isEffectiveStopwatch
            ? `${baseTileValueLabel} · ${t("progress.dayDetails.strictBadge")}`
            : baseTileValueLabel;

    const supportsAddTilePrompt = Platform.OS === "android" && Number(Platform.Version) >= 33;

    return (
        <View className="px-6 mb-6">
            <Text className="text-accent font-bold text-sm tracking-widest uppercase mb-3 ml-2">
                {t("settings.session.section")}
            </Text>

            <View
                className="bg-surfaceElevated border border-border rounded-3xl overflow-hidden"
                style={{
                    elevation: 2,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.06,
                    shadowRadius: 10,
                }}
            >
                <AnimatedPressable
                    onPress={() => setIsModalOpen(true)}
                    hapticMode="light"
                    scaleTo={0.98}
                    className="flex-row items-center justify-between p-5"
                    accessibilityRole="button"
                    accessibilityLabel={defaultTimerA11yLabel}
                >
                    <View className="flex-1 pr-4">
                        <Text className="text-text font-bold text-[16px] mb-1">
                            {t("settings.session.defaultTimerTitle")}
                        </Text>

                        <Text className="text-textSecondary text-sm leading-5">
                            {t("settings.session.defaultTimerDescription")}
                        </Text>
                    </View>

                    <View className="flex-row items-center bg-surface border border-border px-3.5 py-2 rounded-2xl">
                        <Text className="text-text font-bold text-sm mr-1.5 tabular-nums">
                            {defaultTimerValueLabel}
                        </Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                    </View>
                </AnimatedPressable>

                <View className="h-[1px] bg-border/40 mx-5" />

                <View className="p-5">
                    <AnimatedPressable
                        onPress={() => setIsTileModalOpen(true)}
                        hapticMode="light"
                        scaleTo={0.98}
                        className="flex-row items-center justify-between"
                        accessibilityRole="button"
                        accessibilityLabel={t("settings.session.quickTileA11y", { value: tileValueLabel })}
                    >
                        <View className="flex-1 pr-4">
                            <Text className="text-text font-bold text-[16px] mb-1">
                                {t("settings.session.quickTileTitle")}
                            </Text>
                            <Text className="text-textSecondary text-sm leading-5">
                                {t("settings.session.quickTileDescription")}
                            </Text>
                        </View>

                        <View className="flex-row items-center bg-surface border border-border px-3.5 py-2 rounded-2xl">
                            <Text className="text-text font-bold text-sm mr-1.5 tabular-nums">
                                {tileValueLabel}
                            </Text>
                            <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
                        </View>
                    </AnimatedPressable>

                    {supportsAddTilePrompt ? (
                        <View className="mt-3.5">
                            <AnimatedPressable
                                onPress={() => void handleAddTile()}
                                hapticMode="light"
                                scaleTo={0.97}
                                className="self-start flex-row items-center bg-surface border border-border px-3.5 py-2 rounded-2xl"
                                accessibilityRole="button"
                            >
                                <Ionicons name="add-circle-outline" size={16} color={colors.accent} style={{ marginRight: 6 }} />
                                <Text className="text-text font-bold text-xs">
                                    {t("settings.session.quickTileAddButton")}
                                </Text>
                            </AnimatedPressable>
                            {tileStatus && (
                                <Text className="text-textSecondary text-xs mt-2">
                                    {tileStatus}
                                </Text>
                            )}
                        </View>
                    ) : (
                        <Text className="text-textMuted text-xs mt-3 leading-4">
                            {t("settings.session.quickTileHint")}
                        </Text>
                    )}
                </View>
            </View>

            <DefaultTimerModal
                visible={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                currentMinutes={defaultTimer}
                onSelect={handleTimerSelect}
            />

            <DefaultTimerModal
                visible={isTileModalOpen}
                onClose={() => setIsTileModalOpen(false)}
                currentMinutes={tilePreset}
                onSelect={handleTilePresetSelect}
                mode="tile"
                defaultTimerMinutes={defaultTimer}
                isSessionActive={isSessionActive}
                currentStrict={tileStrict}
            />
        </View>
    );
}

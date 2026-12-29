import { ButtonGroup } from "@/components/ButtonGroup";
import { Material3Switch } from "@/components/Material3Switch";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { startTransition, useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

export function SettingsAppearanceCard() {
    const { t } = useTranslation();
    const {
        themeMode,
        setThemeMode,
        colors,
        useDynamicTheme,
        setUseDynamicTheme,
        isDynamicColorSupported,
    } = useTheme();
    const [pendingMode, setPendingMode] = useState<"system" | "light" | "dark" | null>(null);
    const pendingModeRef = useRef<"system" | "light" | "dark" | null>(null);
    const submittedModeRef = useRef<"system" | "light" | "dark" | null>(null);
    const setThemeModeRef = useRef(setThemeMode);
    const rafRef = useRef<number | null>(null);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        setThemeModeRef.current = setThemeMode;
    }, [setThemeMode]);

    useEffect(() => {
        if (submittedModeRef.current === themeMode) {
            submittedModeRef.current = null;
        }
    }, [themeMode]);

    useEffect(() => {
        return () => {
            if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
            if (timerRef.current !== null) clearTimeout(timerRef.current);
            if (pendingModeRef.current !== null) {
                const modeToFlush = pendingModeRef.current;
                pendingModeRef.current = null;
                submittedModeRef.current = modeToFlush;
                setThemeModeRef.current(modeToFlush);
            }
        };
    }, []);

    const displayedMode = pendingMode ?? themeMode;

    const handleSelectMode = (mode: "system" | "light" | "dark") => {
        if (mode === displayedMode) return;

        if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
        if (timerRef.current !== null) clearTimeout(timerRef.current);
        rafRef.current = null;
        timerRef.current = null;

        if (mode === themeMode) {
            if (submittedModeRef.current !== null && submittedModeRef.current !== mode) {
                submittedModeRef.current = null;
                setThemeModeRef.current(mode);
            }
            pendingModeRef.current = null;
            setPendingMode(null);
            return;
        }

        pendingModeRef.current = mode;
        setPendingMode(mode);

        rafRef.current = requestAnimationFrame(() => {
            rafRef.current = null;
            timerRef.current = setTimeout(() => {
                timerRef.current = null;
                pendingModeRef.current = null;
                submittedModeRef.current = mode;
                startTransition(() => {
                    setThemeModeRef.current(mode);
                    setPendingMode(null);
                });
            }, 0);
        });
    };

    const handleDynamicToggle = (val: boolean) => {
        setUseDynamicTheme(val);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    };

    return (
        <View className="px-6 mt-4 mb-5">
            <Text className="text-accent font-bold text-[13px] mb-2.5 ml-2">
                {t("settings.appearance.section")}
            </Text>

            <View className="gap-[2px]">
                <View
                    className="bg-surfaceElevated px-5 py-4"
                    style={{
                        borderTopLeftRadius: 24,
                        borderTopRightRadius: 24,
                        borderBottomLeftRadius: 6,
                        borderBottomRightRadius: 6,
                    }}
                >
                    <View className="flex-row items-start mb-4">
                        <View className="w-7 items-center justify-center mr-4 mt-0.5">
                            <Ionicons name="color-palette-outline" size={22} color={colors.textSecondary} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-text font-bold text-[16px] mb-0.5">{t("settings.appearance.title")}</Text>
                            <Text className="text-textSecondary text-sm leading-5">
                                {t("settings.appearance.description")}
                            </Text>
                        </View>
                    </View>

                    <ButtonGroup
                        options={[
                            {
                                value: "system",
                                label: t("settings.appearance.modes.system"),
                                icon: "settings-outline",
                            },
                            {
                                value: "light",
                                label: t("settings.appearance.modes.light"),
                                icon: "sunny-outline",
                            },
                            {
                                value: "dark",
                                label: t("settings.appearance.modes.dark"),
                                icon: "moon-outline",
                            },
                        ]}
                        value={displayedMode}
                        onChange={handleSelectMode}
                        inactiveSurface="surface"
                    />
                </View>

                <Pressable
                    onPress={() => isDynamicColorSupported && handleDynamicToggle(!useDynamicTheme)}
                    className={`bg-surfaceElevated px-5 py-4 flex-row items-center justify-between ${isDynamicColorSupported ? "active:opacity-80" : "opacity-60"
                        }`}
                    style={{
                        borderTopLeftRadius: 6,
                        borderTopRightRadius: 6,
                        borderBottomLeftRadius: 24,
                        borderBottomRightRadius: 24,
                    }}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: useDynamicTheme, disabled: !isDynamicColorSupported }}
                    accessibilityLabel={t("settings.appearance.dynamicColorsA11y")}
                    disabled={!isDynamicColorSupported}
                >
                    <View className="flex-row items-center flex-1 pr-4">
                        <View className="w-7 items-center justify-center mr-4">
                            <Ionicons name="sparkles-outline" size={22} color={colors.textSecondary} />
                        </View>
                        <View className="flex-1">
                            <Text className="text-text font-bold text-[16px] mb-0.5">
                                {t("settings.appearance.dynamicColorsTitle")}
                            </Text>
                            <Text className="text-textSecondary text-sm leading-5">
                                {isDynamicColorSupported
                                    ? t("settings.appearance.dynamicColorsSupported")
                                    : t("settings.appearance.dynamicColorsUnsupported")}
                            </Text>
                        </View>
                    </View>
                    <Material3Switch
                        value={useDynamicTheme}
                        onValueChange={handleDynamicToggle}
                        disabled={!isDynamicColorSupported}
                    />
                </Pressable>
            </View>
        </View>
    );
}

import { Material3Switch } from "@/components/Material3Switch";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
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

    const handleDynamicToggle = (val: boolean) => {
        setUseDynamicTheme(val);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => { });
    };

    return (
        <View className="px-6 mt-6 mb-6">
            <Text className="text-accent font-bold text-sm tracking-widest uppercase mb-3 ml-2">
                {t("settings.appearance.section")}
            </Text>

            <View
                className="bg-surfaceElevated border border-border rounded-3xl overflow-hidden p-5"
                style={{
                    elevation: 2,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.06,
                    shadowRadius: 10,
                }}
            >
                <View className="mb-4">
                    <Text className="text-text font-bold text-[16px] mb-1">{t("settings.appearance.title")}</Text>
                    <Text className="text-textSecondary text-sm leading-5">
                        {t("settings.appearance.description")}
                    </Text>
                </View>

                <View className="flex-row bg-surface rounded-2xl p-1">
                    {(["system", "light", "dark"] as const).map((mode) => {
                        const isActive = themeMode === mode;
                        const iconName =
                            mode === "system" ? "settings-outline" :
                                mode === "light" ? "sunny-outline" : "moon-outline";
                        const label = t(`settings.appearance.modes.${mode}`);

                        return (
                            <Pressable
                                key={mode}
                                onPress={() => setThemeMode(mode)}
                                className={`flex-1 py-2.5 flex-row items-center justify-center rounded-xl ${isActive ? "bg-accent" : "bg-transparent"
                                    }`}
                            >
                                <Ionicons
                                    name={iconName}
                                    size={16}
                                    color={isActive ? colors.accentForeground : colors.textSecondary}
                                    style={{ marginRight: 6 }}
                                />
                                <Text
                                    className={`text-sm font-medium ${isActive ? "text-accentForeground" : "text-textSecondary"
                                        }`}
                                >
                                    {label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>

                <View className="h-[1px] bg-border my-4" />

                <Pressable
                    onPress={() => isDynamicColorSupported && handleDynamicToggle(!useDynamicTheme)}
                    className={`flex-row items-center justify-between ${isDynamicColorSupported ? "active:opacity-80" : "opacity-60"
                        }`}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: useDynamicTheme, disabled: !isDynamicColorSupported }}
                    accessibilityLabel={t("settings.appearance.dynamicColorsA11y")}
                    disabled={!isDynamicColorSupported}
                >
                    <View className="flex-1 pr-4">
                        <View className="flex-row items-center gap-2 mb-1">
                            <Text className="text-text font-bold text-[16px]">
                                {t("settings.appearance.dynamicColorsTitle")}
                            </Text>
                        </View>
                        <Text className="text-textSecondary text-sm leading-5">
                            {isDynamicColorSupported
                                ? t("settings.appearance.dynamicColorsSupported")
                                : t("settings.appearance.dynamicColorsUnsupported")}
                        </Text>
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

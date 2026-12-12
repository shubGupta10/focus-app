import { AnimatedPressable } from "@/components/AnimatedPressable";
import { CoinIcon } from "@/components/CoinIcon";
import { useTheme } from "@/contexts/ThemeContext";
import { OrbBackground } from "@/features/session/components/orb-themes";
import Ionicons from "@expo/vector-icons/Ionicons";
import React from "react";
import { Pressable, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopItem } from "../data/shopCatalog";
import { formatCoinBalance } from "@/features/stats/utils/stats_utils";
import { useTranslation } from "react-i18next";

interface ShopHeroPreviewProps {
    selectedStyle: ShopItem;
    animationThemeValue?: string;
    accentColorOverride?: string;
    totalCoins: number;
    isFocused: boolean;
    onBack: () => void;
    onSecretBoost?: () => void;
    streakMilestoneDays?: number;
}

export function ShopHeroPreview({
    selectedStyle,
    animationThemeValue,
    accentColorOverride,
    totalCoins,
    isFocused,
    onBack,
    onSecretBoost,
    streakMilestoneDays,
}: ShopHeroPreviewProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();

    const orbThemeValue = animationThemeValue || selectedStyle?.themeValue || "solar";
    const previewAccent = accentColorOverride || colors.accent;
    const topLayoutHeight = Math.round(height * 0.49);
    const previewSize = Math.min(235, Math.round(width * 0.60));
    const previewScale = previewSize / 340;

    return (
        <View
            style={{
                height: topLayoutHeight,
                paddingTop: insets.top > 0 ? insets.top + 8 : 16,
            }}
            className="justify-between items-center"
        >
            <View className="w-full flex-row items-center justify-between px-6">
                <AnimatedPressable
                    onPress={onBack}
                    hapticMode="light"
                    scaleTo={0.88}
                    className="w-11 h-11 rounded-full items-center justify-center border border-border"
                    style={{ backgroundColor: colors.surfaceElevated, elevation: 1 }}
                    accessibilityRole="button"
                    accessibilityLabel={t("common.actions.goBack")}
                >
                    <Ionicons name="chevron-back" size={20} color={colors.text} />
                </AnimatedPressable>

                <Pressable
                    onLongPress={onSecretBoost}
                    delayLongPress={600}
                    className="h-11 px-4 rounded-full flex-row items-center border border-border active:opacity-85"
                    style={{ backgroundColor: colors.surfaceElevated, elevation: 1 }}
                    accessibilityRole="button"
                    accessibilityLabel={t("shop.hero.coinBalanceA11y", { coins: totalCoins })}
                >
                    <CoinIcon size={18} />
                    <Text className="text-text font-bold text-base ml-2">
                        {formatCoinBalance(totalCoins)}
                    </Text>
                </Pressable>
            </View>

            <View className="flex-1 items-center justify-center my-1">
                <View
                    style={{
                        width: previewSize,
                        height: previewSize,
                        alignItems: "center",
                        justifyContent: "center",
                    }}
                >
                    <View
                        style={{
                            width: 340,
                            height: 340,
                            transform: [{ scale: previewScale }],
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <OrbBackground
                            themeValue={orbThemeValue}
                            isActive={isFocused}
                            colorAccent={previewAccent}
                            colorTrack={colors.textSecondary}
                            colorDotCenter={previewAccent}
                            outerRadius={156}
                            innerRadius={126}
                            sessionProgress={null}
                            minuteProgress={null}
                        />
                    </View>
                </View>
            </View>

            <View className="items-center px-6 pb-3">
                <Text
                    className="text-text font-black text-2xl text-center tracking-tight"
                    numberOfLines={1}
                >
                    {selectedStyle ? t(`shop.items.${selectedStyle.id}.name`, { defaultValue: selectedStyle.name }) : ""}
                </Text>
                <View style={{ height: 38 }} className="justify-center px-6 mt-1">
                    <Text
                        className="text-textSecondary text-[13px] font-normal text-center leading-[18px]"
                        numberOfLines={2}
                    >
                        {selectedStyle ? t(`shop.items.${selectedStyle.id}.description`, { defaultValue: selectedStyle.description }) : ""}
                    </Text>
                </View>
                {streakMilestoneDays ? (
                    <Text
                        className="text-[11px] font-semibold mt-0.5"
                        style={{ color: colors.accent }}
                    >
                        {t("shop.hero.unlockFreeAtStreak", { days: streakMilestoneDays })}
                    </Text>
                ) : null}
            </View>
        </View>
    );
}

import { CoinIcon } from "@/components/CoinIcon";
import { SpringPressable } from "@/components/SpringPressable";
import { Colors } from "@/constants/Colors";
import { useTheme } from "@/contexts/ThemeContext";
import { getOrbBackground } from "@/features/session/components/orb-themes";
import Ionicons from "@expo/vector-icons/Ionicons";
import React, { memo } from "react";
import { Text, View } from "react-native";
import { isNewShopItem, ShopItem } from "../data/shopCatalog";
import { formatCoinBalance } from "@/features/stats/utils/stats_utils";
import { useTranslation } from "react-i18next";

interface ShopStyleTileProps {
    item: ShopItem;
    isSelected: boolean;
    isEquipped: boolean;
    isOwned: boolean;
    canAfford: boolean;
    onSelect: (item: ShopItem) => void;
}

export const ShopStyleTile = memo(function ShopStyleTile({
    item,
    isSelected,
    isEquipped,
    isOwned,
    canAfford,
    onSelect,
}: ShopStyleTileProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode } = useTheme();
    const localizedName = t(`shop.items.${item.id}.name`, { defaultValue: item.name });
    const showNewBadge = isNewShopItem(item);
    const newLabel = t("shop.status.new", { defaultValue: "New" });

    const OrbBg = getOrbBackground(item.themeValue);
    const swatchColor =
        item.type === "theme"
            ? item.id === "theme_default"
                ? (isDarkMode ? Colors.dark.accent : Colors.light.accent)
                : (item.hexColor ?? colors.accent)
            : colors.accent;

    const accessibilityStatus = isEquipped
        ? t("shop.status.equipped")
        : isOwned
            ? t("shop.status.owned")
            : canAfford
                ? t("shop.status.coinsA11y", { cost: item.cost })
                : t("shop.status.lockedA11y", { cost: item.cost });

    return (
        <SpringPressable
            animation="tile"
            baseRadius={16}
            pressedRadius={24}
            hapticMode="light"
            onPress={() => onSelect(item)}
            className="flex-1 p-2 rounded-[16px]"
            style={{
                backgroundColor: isEquipped ? colors.accent : colors.surfaceElevated,
                borderWidth: isSelected ? 2 : 0,
                borderColor: isSelected
                    ? (isEquipped ? colors.accentForeground : colors.accent)
                    : "transparent",
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${localizedName}${showNewBadge ? `, ${newLabel}` : ""}, ${accessibilityStatus}`}
        >
            <View
                className="w-full h-[74px] rounded-[10px] items-center justify-center overflow-hidden"
                style={{ backgroundColor: colors.background }}
            >
                {item.type === "theme" ? (
                    <View
                        className="w-12 h-12 rounded-full items-center justify-center"
                        style={{ backgroundColor: swatchColor + "2E" }}
                    >
                        <View
                            className="w-7 h-7 rounded-full"
                            style={{
                                backgroundColor: swatchColor,
                                borderWidth: 1.5,
                                borderColor: colors.border,
                            }}
                        />
                    </View>
                ) : (
                    <View
                        pointerEvents="none"
                        style={{
                            position: "absolute",
                            width: 340,
                            height: 340,
                            alignItems: "center",
                            justifyContent: "center",
                            transform: [{ scale: 0.22 }],
                        }}
                    >
                        <OrbBg
                            isActive={false}
                            colorAccent={colors.accent}
                            colorTrack={colors.accent}
                            colorDotCenter={colors.accent}
                            outerRadius={156}
                            innerRadius={126}
                            sessionProgress={null}
                            minuteProgress={null}
                        />
                    </View>
                )}
                {showNewBadge && (
                    <View
                        pointerEvents="none"
                        className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full"
                        style={{ backgroundColor: colors.accent }}
                    >
                        <Text
                            className="text-[10px] font-bold"
                            style={{ color: colors.accentForeground }}
                        >
                            {newLabel}
                        </Text>
                    </View>
                )}
            </View>

            <Text
                className="font-bold text-[12px] text-center mt-1.5 tracking-tight px-0.5"
                style={{ color: isEquipped ? colors.accentForeground : colors.text }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
            >
                {localizedName}
            </Text>

            <View className="flex-row items-center justify-center mt-1 h-4">
                {isEquipped ? (
                    <View className="flex-row items-center justify-center">
                        <Ionicons
                            name="checkmark"
                            size={11}
                            color={colors.accentForeground}
                            style={{ marginRight: 2 }}
                        />
                        <Text
                            style={{ color: colors.accentForeground }}
                            className="text-[11px] font-bold"
                        >
                            {t("shop.status.equipped")}
                        </Text>
                    </View>
                ) : isOwned ? (
                    <Text className="text-textSecondary text-[11px] font-semibold">
                        {t("shop.status.owned")}
                    </Text>
                ) : canAfford ? (
                    <>
                        <CoinIcon size={11.5} />
                        <Text className="text-text text-[11px] font-bold ml-1 tabular-nums">
                            {formatCoinBalance(item.cost)}
                        </Text>
                    </>
                ) : (
                    <>
                        <Ionicons
                            name="lock-closed"
                            size={10.5}
                            color={colors.textMuted}
                            style={{ marginRight: 3 }}
                        />
                        <Text className="text-textMuted text-[11px] font-semibold tabular-nums">
                            {formatCoinBalance(item.cost)}
                        </Text>
                    </>
                )}
            </View>
        </SpringPressable>
    );
});

import { SpringPressable } from "@/components/SpringPressable";
import { CoinIcon } from "@/components/CoinIcon";
import { GlobalLoader } from "@/components/GlobalLoader";
import { useTheme } from "@/contexts/ThemeContext";
import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopItem } from "../data/shopCatalog";
import { useTranslation } from "react-i18next";
import { useLanguage } from "@/contexts/LanguageContext";

interface ShopActionBarProps {
    selectedStyle: ShopItem;
    totalCoins: number;
    isSelectedEquipped: boolean;
    isSelectedOwned: boolean;
    canAffordSelected: boolean;
    isProcessing: boolean;
    onEquip: (id: string) => void;
    onBuy: (item: ShopItem) => void;
}

export function ShopActionBar({
    selectedStyle,
    totalCoins,
    isSelectedEquipped,
    isSelectedOwned,
    canAffordSelected,
    isProcessing,
    onEquip,
    onBuy,
}: ShopActionBarProps) {
    const { t } = useTranslation();
    const { dateLocale } = useLanguage();
    const { colors } = useTheme();
    const insets = useSafeAreaInsets();
    const localizedName = selectedStyle
        ? t(`shop.items.${selectedStyle.id}.name`, { defaultValue: selectedStyle.name })
        : "";

    return (
        <View
            className="border-t border-border px-6 pt-2"
            style={{
                backgroundColor: colors.surface,
                paddingBottom: insets.bottom > 0 ? insets.bottom : 12,
            }}
        >
            {!isSelectedOwned && selectedStyle ? (
                <Text className="text-textSecondary text-[12.5px] font-medium text-center mb-1.5">
                    {canAffordSelected
                        ? t("shop.actionBar.remainingCoins", {
                            count: (totalCoins - selectedStyle.cost).toLocaleString(dateLocale) as any,
                        })
                        : t("shop.actionBar.itemCost", {
                            name: localizedName,
                            cost: selectedStyle.cost.toLocaleString(dateLocale),
                        })}
                </Text>
            ) : null}

            {isSelectedEquipped ? (
                <View
                    className="w-full h-12 rounded-full items-center justify-center"
                    style={{ backgroundColor: colors.surfaceElevated }}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: true }}
                    accessibilityLabel={t("shop.actionBar.equipped")}
                >
                    <Text style={{ color: colors.textSecondary }} className="font-bold text-[15px]">
                        {t("shop.actionBar.equipped")}
                    </Text>
                </View>
            ) : isSelectedOwned ? (
                <SpringPressable
                    animation="pill"
                    disabled={isProcessing}
                    onPress={() => onEquip(selectedStyle.id)}
                    hapticMode="light"
                    className="w-full h-12 rounded-full items-center justify-center"
                    style={{ backgroundColor: colors.accent }}
                    accessibilityRole="button"
                    accessibilityLabel={t("shop.actionBar.equipA11y", { name: localizedName })}
                >
                    {isProcessing ? (
                        <GlobalLoader size="small" color={colors.accentForeground} />
                    ) : (
                        <Text className="text-accentForeground font-bold text-[15px]">
                            {t("shop.actionBar.equip")}
                        </Text>
                    )}
                </SpringPressable>
            ) : canAffordSelected ? (
                <SpringPressable
                    animation="pill"
                    disabled={isProcessing}
                    onPress={() => onBuy(selectedStyle)}
                    hapticMode="medium"
                    className="w-full h-12 rounded-full flex-row items-center justify-center"
                    style={{ backgroundColor: colors.accent }}
                    accessibilityRole="button"
                    accessibilityLabel={t("shop.actionBar.buyA11y", {
                        name: localizedName,
                        cost: selectedStyle.cost.toLocaleString(dateLocale),
                    })}
                >
                    {isProcessing ? (
                        <GlobalLoader size="small" color={colors.accentForeground} />
                    ) : (
                        <>
                            <CoinIcon size={17} />
                            <Text className="text-accentForeground font-bold text-[15px] ml-2 tabular-nums">
                                {t("shop.actionBar.buyFor", {
                                    cost: selectedStyle.cost.toLocaleString(dateLocale),
                                })}
                            </Text>
                        </>
                    )}
                </SpringPressable>
            ) : (
                <View
                    className="w-full h-12 rounded-full items-center justify-center"
                    style={{ backgroundColor: colors.surfaceElevated }}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: true }}
                    accessibilityLabel={t("shop.actionBar.needMoreCoins", {
                        count: (selectedStyle ? selectedStyle.cost - totalCoins : 0).toLocaleString(dateLocale) as any,
                    })}
                >
                    <Text style={{ color: colors.textSecondary }} className="font-bold text-[15px]">
                        {t("shop.actionBar.needMoreCoins", {
                            count: (selectedStyle ? selectedStyle.cost - totalCoins : 0).toLocaleString(dateLocale) as any,
                        })}
                    </Text>
                </View>
            )}
        </View>
    );
}

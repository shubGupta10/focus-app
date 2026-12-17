import { AnimatedPressable } from "@/components/AnimatedPressable";
import { GlobalLoader } from "@/components/GlobalLoader";
import { Colors } from "@/constants/Colors";
import { useTheme } from "@/contexts/ThemeContext";
import { ShopActionBar } from "@/features/shop/components/ShopActionBar";
import { ShopHeroPreview } from "@/features/shop/components/ShopHeroPreview";
import { ShopStyleTile } from "@/features/shop/components/ShopStyleTile";
import { getShopItemAddedTime, ShopItem } from "@/features/shop/data/shopCatalog";
import { useShopController } from "@/features/shop/hooks/useShopController";
import { STREAK_MILESTONES } from "@/features/streak/data/streakMilestones";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

type ShopTab = "animation" | "theme";
type ShopGridCell = ShopItem | { id: string; isSpacer: true };

function padGridRows(items: ShopItem[], columns = 3): ShopGridCell[] {
    const remainder = items.length % columns;
    if (remainder === 0) return items;
    const spacerCount = columns - remainder;
    return [
        ...items,
        ...Array.from({ length: spacerCount }, (_, idx) => ({
            id: `__spacer_${idx}`,
            isSpacer: true as const,
        })),
    ];
}

export default function ShopScreen() {
    const { t } = useTranslation();
    const { activeStyle, colors, isDarkMode } = useTheme();
    const { previewId } = useLocalSearchParams<{ previewId?: string }>();
    const [isFocused, setIsFocused] = useState(true);
    const [animationsReady, setAnimationsReady] = useState(false);
    const [themesMounted, setThemesMounted] = useState(false);
    const animationListRef = useRef<FlatList<ShopGridCell>>(null);
    const initialScrolledRef = useRef(false);

    useFocusEffect(
        useCallback(() => {
            setIsFocused(true);
            return () => setIsFocused(false);
        }, [])
    );

    const {
        catalog,
        purchasedItems,
        equippedTheme,
        equippedAnimation,
        totalCoins,
        isLoading,
        isProcessing,
        handleBuyItem,
        handleEquipItem,
        handleSecretBoost,
    } = useShopController();

    const initialPreviewItem = useMemo(
        () => catalog.find((item) => item.id === previewId),
        [catalog, previewId]
    );

    const [activeTab, setActiveTab] = useState<ShopTab>(() => initialPreviewItem?.type ?? "animation");

    const allAnimations = useMemo(() => {
        const animations = catalog.filter((item) => item.type === "animation");
        return [...animations].sort((a, b) => {
            if (a.id === "animation_solar") return -1;
            if (b.id === "animation_solar") return 1;
            const aTime = getShopItemAddedTime(a);
            const bTime = getShopItemAddedTime(b);
            if (aTime !== null && bTime !== null) return bTime - aTime;
            if (aTime !== null) return -1;
            if (bTime !== null) return 1;
            return 0;
        });
    }, [catalog]);
    const allThemes = useMemo(
        () => catalog.filter((item) => item.type === "theme"),
        [catalog]
    );

    const animationGridData = useMemo(() => padGridRows(allAnimations, 3), [allAnimations]);
    const themeGridData = useMemo(() => padGridRows(allThemes, 3), [allThemes]);

    const [customAnimationId, setSelectedAnimationId] = useState<string | null>(
        () => (initialPreviewItem?.type === "animation" ? initialPreviewItem.id : null)
    );
    const [customThemeId, setSelectedThemeId] = useState<string | null>(
        () => (initialPreviewItem?.type === "theme" ? initialPreviewItem.id : null)
    );

    const selectedAnimationId = customAnimationId ?? equippedAnimation;
    const selectedThemeId = customThemeId ?? equippedTheme;

    useEffect(() => {
        const frameId = requestAnimationFrame(() => {
            setAnimationsReady(true);
        });
        return () => cancelAnimationFrame(frameId);
    }, []);

    useEffect(() => {
        if (activeTab === "theme" && !themesMounted) {
            const frameId = requestAnimationFrame(() => {
                setThemesMounted(true);
            });
            return () => cancelAnimationFrame(frameId);
        }
    }, [activeTab, themesMounted]);

    useEffect(() => {
        const targetId = customAnimationId ?? equippedAnimation;
        if (initialScrolledRef.current || !animationsReady || isLoading || !targetId) return;
        const index = allAnimations.findIndex((item) => item.id === targetId);
        if (index >= 6 && animationListRef.current) {
            initialScrolledRef.current = true;
            const timer = setTimeout(() => {
                try {
                    animationListRef.current?.scrollToOffset({
                        offset: Math.floor(index / 3) * 140,
                        animated: true,
                    });
                } catch { }
            }, 120);
            return () => clearTimeout(timer);
        }
    }, [animationsReady, isLoading, customAnimationId, equippedAnimation, allAnimations]);

    const equippedAnimationItem = useMemo(
        () => allAnimations.find((item) => item.id === equippedAnimation) || allAnimations[0],
        [allAnimations, equippedAnimation]
    );
    const selectedAnimation = useMemo(
        () => allAnimations.find((item) => item.id === selectedAnimationId) || allAnimations[0],
        [allAnimations, selectedAnimationId]
    );
    const selectedTheme = useMemo(
        () => allThemes.find((item) => item.id === selectedThemeId) || allThemes[0],
        [allThemes, selectedThemeId]
    );

    const selectedItem = activeTab === "animation" ? selectedAnimation : selectedTheme;
    const activeEquippedId = activeTab === "animation" ? equippedAnimation : equippedTheme;

    const isSelectedEquipped = activeEquippedId === selectedItem?.id;
    const isSelectedOwned = selectedItem ? purchasedItems.has(selectedItem.id) : false;
    const canAffordSelected = selectedItem ? totalCoins >= selectedItem.cost : false;
    const streakMilestone = selectedItem?.type === "animation"
        ? STREAK_MILESTONES.find((m) => m.type === "animation" && m.itemId === selectedItem.id)
        : undefined;

    const themePreviewAccent = useMemo(() => {
        if (activeTab !== "theme" || !selectedTheme) return undefined;
        return selectedTheme.id === "theme_default"
            ? (isDarkMode ? Colors.dark.accent : Colors.light.accent)
            : selectedTheme.hexColor;
    }, [activeTab, selectedTheme, isDarkMode]);

    const renderAnimationCell = useCallback(
        ({ item }: { item: ShopGridCell }) => {
            if ("isSpacer" in item) {
                return <View className="flex-1 p-2" pointerEvents="none" />;
            }
            return (
                <ShopStyleTile
                    item={item}
                    isSelected={selectedAnimationId === item.id}
                    isEquipped={equippedAnimation === item.id}
                    isOwned={purchasedItems.has(item.id)}
                    canAfford={totalCoins >= item.cost}
                    onSelect={(selected) => setSelectedAnimationId(selected.id)}
                />
            );
        },
        [selectedAnimationId, equippedAnimation, purchasedItems, totalCoins]
    );

    const renderThemeCell = useCallback(
        ({ item }: { item: ShopGridCell }) => {
            if ("isSpacer" in item) {
                return <View className="flex-1 p-2" pointerEvents="none" />;
            }
            return (
                <ShopStyleTile
                    item={item}
                    isSelected={selectedThemeId === item.id}
                    isEquipped={equippedTheme === item.id}
                    isOwned={purchasedItems.has(item.id)}
                    canAfford={totalCoins >= item.cost}
                    onSelect={(selected) => setSelectedThemeId(selected.id)}
                />
            );
        },
        [selectedThemeId, equippedTheme, purchasedItems, totalCoins]
    );

    if (allAnimations.length === 0) {
        return (
            <View
                className="flex-1 bg-background items-center justify-center"
                style={activeStyle}
            >
                <GlobalLoader size="large" color={colors.accent} />
            </View>
        );
    }

    const isActiveTabReady =
        !isLoading && (activeTab === "animation" ? animationsReady : themesMounted);

    return (
        <View className="flex-1 bg-background" style={activeStyle}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />

            <ShopHeroPreview
                selectedStyle={selectedItem}
                animationThemeValue={
                    activeTab === "animation"
                        ? selectedAnimation?.themeValue
                        : equippedAnimationItem?.themeValue
                }
                accentColorOverride={themePreviewAccent}
                totalCoins={totalCoins}
                isFocused={isFocused}
                onBack={() => router.back()}
                onSecretBoost={handleSecretBoost}
                streakMilestoneDays={!isSelectedOwned ? streakMilestone?.days : undefined}
            />

            <View
                className="flex-1 rounded-t-[28px] overflow-hidden"
                style={{ backgroundColor: colors.surface }}
            >
                <View className="px-4 pt-4 pb-2.5">
                    <View
                        className="w-full flex-row rounded-2xl p-1 border border-border"
                        style={{ backgroundColor: colors.surfaceElevated }}
                    >
                        {(
                            [
                                { key: "animation", label: t("shop.tabs.animations"), icon: "sparkles-outline" as const },
                                { key: "theme", label: t("shop.tabs.themes"), icon: "color-palette-outline" as const },
                            ] as const
                        ).map((tab) => {
                            const isActive = activeTab === tab.key;
                            return (
                                <AnimatedPressable
                                    key={tab.key}
                                    onPress={() => setActiveTab(tab.key)}
                                    hapticMode="light"
                                    scaleTo={0.98}
                                    className="flex-1 py-2.5 px-3 rounded-xl flex-row items-center justify-center"
                                    style={{
                                        backgroundColor: isActive ? colors.accent : "transparent",
                                    }}
                                    accessibilityRole="tab"
                                    accessibilityState={{ selected: isActive }}
                                    accessibilityLabel={tab.label}
                                >
                                    <Ionicons
                                        name={tab.icon}
                                        size={15}
                                        color={isActive ? colors.accentForeground : colors.textSecondary}
                                        style={{ marginRight: 6 }}
                                    />
                                    <Text
                                        className={`text-[13.5px] ${isActive ? "font-bold" : "font-medium"}`}
                                        style={{
                                            color: isActive ? colors.accentForeground : colors.textSecondary,
                                        }}
                                        numberOfLines={1}
                                    >
                                        {tab.label}
                                    </Text>
                                </AnimatedPressable>
                            );
                        })}
                    </View>
                </View>

                <View className="flex-1">
                    {!isActiveTabReady && (
                        <View className="flex-1 items-center justify-center pb-6">
                            <GlobalLoader size="small" color={colors.accent} />
                        </View>
                    )}

                    {!isLoading && animationsReady && (
                        <View
                            style={{
                                flex: 1,
                                display: activeTab === "animation" ? "flex" : "none",
                            }}
                        >
                            <FlatList
                                ref={animationListRef}
                                data={animationGridData}
                                keyExtractor={(item) => item.id}
                                numColumns={3}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={{
                                    paddingHorizontal: 16,
                                    paddingTop: 4,
                                    paddingBottom: 20,
                                    gap: 10,
                                }}
                                columnWrapperStyle={{ gap: 10 }}
                                onScrollToIndexFailed={(info) => {
                                    animationListRef.current?.scrollToOffset({
                                        offset: Math.floor(info.index / 3) * 140,
                                        animated: true,
                                    });
                                }}
                                renderItem={renderAnimationCell}
                            />
                        </View>
                    )}

                    {!isLoading && themesMounted && (
                        <View
                            style={{
                                flex: 1,
                                display: activeTab === "theme" ? "flex" : "none",
                            }}
                        >
                            <FlatList
                                data={themeGridData}
                                keyExtractor={(item) => item.id}
                                numColumns={3}
                                showsVerticalScrollIndicator={false}
                                contentContainerStyle={{
                                    paddingHorizontal: 16,
                                    paddingTop: 4,
                                    paddingBottom: 20,
                                    gap: 10,
                                }}
                                columnWrapperStyle={{ gap: 10 }}
                                renderItem={renderThemeCell}
                            />
                        </View>
                    )}
                </View>
            </View>

            <ShopActionBar
                selectedStyle={selectedItem}
                totalCoins={totalCoins}
                isSelectedEquipped={isSelectedEquipped}
                isSelectedOwned={isSelectedOwned}
                canAffordSelected={canAffordSelected}
                isProcessing={isProcessing}
                onEquip={handleEquipItem}
                onBuy={handleBuyItem}
            />
        </View>
    );
}

import { useTheme } from "@/contexts/ThemeContext";
import { useSettings } from "@/hooks/useSettings";
import { useUserStats } from "@/hooks/useUserStats";
import { getPurchasedItems, purchasedItem } from "@/features/shop/db/shopRepository";
import { useFocusEffect } from "expo-router";
import { useSQLiteContext } from "expo-sqlite";
import { useCallback, useState } from "react";
import { Alert, Platform, ToastAndroid } from "react-native";
import { SHOP_CATALOG, ShopItem } from "../data/shopCatalog";
import { analytics } from "@/utils/analytics";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAppStore } from "@/store/useAppStore";
import * as Haptics from "expo-haptics";
import i18n from "@/i18n";
import { useLanguage } from "@/contexts/LanguageContext";

export function useShopController() {
    const db = useSQLiteContext();
    const { stats, refreshStats } = useUserStats();
    const { getSetting, setSetting } = useSettings();
    const { setGlobalOrbTheme } = useTheme();
    const { dateLocale } = useLanguage();

    const [purchasedItems, setPurchasedItems] = useState<Set<string>>(new Set(["theme_default", "animation_solar"]));
    const [equippedTheme, setEquippedTheme] = useState<string>("theme_default");
    const [equippedAnimation, setEquippedAnimation] = useState<string>("animation_solar");
    const [isLoading, setIsLoading] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);


    const loadShopData = useCallback(async () => {
        try {
            const items = await getPurchasedItems(db);
            setPurchasedItems(new Set(["theme_default", "animation_solar", ...items]));
            const currentTheme = await getSetting("equipped_orb_theme");
            if (currentTheme) {
                setEquippedTheme(currentTheme);
            }
            const currentAnimation = await getSetting("equipped_orb_animation");
            if (currentAnimation) {
                setEquippedAnimation(currentAnimation);
            }
        } finally {
            setIsLoading(false);
        }
    }, [db, getSetting]);


    useFocusEffect(
        useCallback(() => {
            loadShopData();
            refreshStats();
        }, [loadShopData, refreshStats])
    );


    const handleBuyItem = async (item: ShopItem) => {
        const localizedName = i18n.t(`shop.items.${item.id}.name`, { defaultValue: item.name });
        if (stats.total_coins < item.cost) {
            Alert.alert(
                i18n.t("shop.alerts.notEnoughCoinsTitle"),
                i18n.t("shop.alerts.notEnoughCoinsBody", {
                    count: (item.cost - stats.total_coins).toLocaleString(dateLocale) as any,
                    name: localizedName,
                })
            );
            return;
        }


        Alert.alert(
            item.type === "animation"
                ? i18n.t("shop.alerts.unlockAnimationTitle", { defaultValue: "Unlock Animation" })
                : i18n.t("shop.alerts.unlockTitle"),
            i18n.t("shop.alerts.unlockBody", {
                name: localizedName,
                cost: item.cost.toLocaleString(dateLocale),
            }),
            [
                { text: i18n.t("common.actions.cancel"), style: "cancel" },
                {
                    text: i18n.t("shop.alerts.unlockButton"),
                    onPress: async () => {
                        setIsProcessing(true);
                        const success = await purchasedItem(db, item.id, item.cost);
                        if (success) {
                            await loadShopData();
                            await refreshStats();
                            await handleEquipItem(item.id);

                            analytics.track("theme_purchased", {
                                item_id: item.id,
                                item_type: item.type,
                                cost: item.cost,
                            })
                        } else {
                            Alert.alert(
                                i18n.t("common.alerts.error"),
                                i18n.t("shop.alerts.transactionFailed")
                            );
                        }
                        setIsProcessing(false);
                    }
                }
            ]
        )
    };

    const handleEquipItem = async (itemId: string) => {
        const item = SHOP_CATALOG.find(i => i.id === itemId);
        if (!item) return;
        if (item.type === "theme") {
            await setSetting("equipped_orb_theme", itemId);
            setEquippedTheme(itemId);
            setGlobalOrbTheme(itemId);
        } else if (item.type === "animation") {
            await setSetting("equipped_orb_animation", itemId);
            setEquippedAnimation(itemId);
        }
        analytics.track("theme_equipped", {
            item_id: item.id,
            item_type: item.type,
        });
    };

    const handleSecretBoost = async () => {
        try {
            const hasClaimed = await AsyncStorage.getItem("userSecret");
            if (hasClaimed) {
                if (Platform.OS === "android") {
                    ToastAndroid.show(i18n.t("shop.alerts.secretAlreadyClaimed"), ToastAndroid.SHORT);
                } else {
                    Alert.alert(
                        i18n.t("shop.alerts.secretAlreadyClaimedTitle"),
                        i18n.t("shop.alerts.secretAlreadyClaimed")
                    );
                }
                return;
            }

            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
            await db.runAsync("UPDATE user_stats SET total_coins = total_coins + 10000 WHERE id = 1");
            useAppStore.getState().updateStatsLocally(10000, 0, 0);
            await refreshStats();
            await AsyncStorage.setItem("userSecret", "true");
            if (Platform.OS === "android") {
                ToastAndroid.show(i18n.t("shop.alerts.secretAdded"), ToastAndroid.SHORT);
            } else {
                Alert.alert(
                    i18n.t("shop.alerts.secretUnlockedTitle"),
                    i18n.t("shop.alerts.secretAdded")
                );
            }
        } catch (e) {
            console.error("Failed to add coins:", e);
        }
    };

    return {
        catalog: SHOP_CATALOG,
        purchasedItems,
        equippedTheme,
        equippedAnimation,
        totalCoins: stats.total_coins,
        isLoading,
        isProcessing,
        handleBuyItem,
        handleEquipItem,
        handleSecretBoost,
    };
}
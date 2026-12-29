import { AnimatedPressable } from "@/components/AnimatedPressable";
import { useTheme } from "@/contexts/ThemeContext";
import i18n from "@/i18n";
import { NotificationItem, useNotification } from "@/hooks/useNotifications";
import { formatTimeAgo } from "@/utils/timeUtils";
import Ionicons from "@expo/vector-icons/Ionicons";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Alert, Linking, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";

export default function NotificationScreen() {
    const { t } = useTranslation();
    const { activeStyle, colors, isDarkMode } = useTheme();
    const { notifications, grouped, markAllAsRead, clearAll } = useNotification();

    const getLocalizedNotification = (item: NotificationItem) => {
        if (item.id.startsWith("session_")) {
            const nums = item.description.match(/\d+/g);
            if (nums && nums.length >= 2) {
                const minutes = Number(nums[0]);
                const coins = Number(nums[1]);
                const resources = Object.values(i18n.options.resources ?? {}) as {
                    translation?: { notifications?: { generated?: { sessionStrictTitle?: string } } };
                }[];
                const isStrict = resources.some(
                    (r) => r.translation?.notifications?.generated?.sessionStrictTitle === item.title
                );
                return {
                    title: t(
                        isStrict
                            ? "notifications.generated.sessionStrictTitle"
                            : "notifications.generated.sessionNormalTitle"
                    ),
                    description: t("notifications.generated.sessionDescription", {
                        count: minutes,
                        minutes,
                        coins,
                    }),
                    actionLabel: item.action_label,
                };
            }
        }

        if (item.id.startsWith("defense_")) {
            const match = item.title.match(/\d+/) ?? item.description.match(/\d+/);
            if (match) {
                const count = Number(match[0]);
                return {
                    title: t("notifications.generated.defenseTitle", { count }),
                    description: t("notifications.generated.defenseDescription", { count }),
                    actionLabel: item.action_label,
                };
            }
        }

        if (item.id.startsWith("ota_celebrate_")) {
            const version = item.id.slice("ota_celebrate_".length);
            if (version) {
                return {
                    title: t("notifications.generated.updatedTitle", { version }),
                    description: t("notifications.generated.updatedDescription", { version }),
                    actionLabel: item.action_label,
                };
            }
        }

        if (item.id.startsWith("update_")) {
            const version = item.id.slice("update_".length);
            if (version) {
                return {
                    title: t("notifications.generated.fullUpdateTitle", { version }),
                    description: item.description || t("notifications.generated.fullUpdateFallbackDesc"),
                    actionLabel: item.action_label ? t("notifications.generated.viewUpdate") : null,
                };
            }
        }

        return {
            title: item.title,
            description: item.description,
            actionLabel: item.action_label,
        };
    };

    useEffect(() => {
        markAllAsRead();
    }, [markAllAsRead]);

    const handleClearAll = () => {
        if (notifications.length === 0) return;

        Alert.alert(
            t("notifications.clearDialog.title"),
            t("notifications.clearDialog.body"),
            [
                { text: t("common.actions.cancel"), style: "cancel" },
                { text: t("common.actions.clearAll"), style: "destructive", onPress: () => clearAll() }
            ]
        );
    };

    const getBadgeConfig = (type: NotificationItem["type"]) => {
        switch (type) {
            case "milestone":
                return {
                    name: "flame-outline" as const,
                    color: colors.accent,
                    bg: colors.accentMuted,
                };
            case "session":
                return {
                    name: "time-outline" as const,
                    color: colors.accent,
                    bg: colors.accentMuted,
                };
            case "defense":
                return {
                    name: "shield-checkmark-outline" as const,
                    color: colors.success,
                    bg: colors.successMuted,
                };
            case "update":
            default:
                return {
                    name: "sparkles-outline" as const,
                    color: colors.accent,
                    bg: colors.accentMuted,
                };
        }
    };

    const renderCard = (item: NotificationItem, index: number, total: number) => {
        const badge = getBadgeConfig(item.type);
        const localized = getLocalizedNotification(item);
        const isFirst = index === 0;
        const isLast = index === total - 1;
        return (
            <View
                key={item.id}
                className="bg-surfaceElevated px-5 py-4 flex-row items-start"
                style={{
                    borderTopLeftRadius: isFirst ? 24 : 6,
                    borderTopRightRadius: isFirst ? 24 : 6,
                    borderBottomLeftRadius: isLast ? 24 : 6,
                    borderBottomRightRadius: isLast ? 24 : 6,
                }}
            >
                <View
                    style={{ backgroundColor: badge.bg }}
                    className="w-10 h-10 rounded-full items-center justify-center mr-3.5 mt-0.5"
                >
                    <Ionicons name={badge.name} size={18} color={badge.color} />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-center justify-between">
                        <Text
                            className="text-text font-semibold text-[15px] flex-1 mr-2"
                            numberOfLines={1}
                        >
                            {localized.title}
                        </Text>
                        <Text className="text-textMuted text-xs font-normal">
                            {formatTimeAgo(item.timestamp)}
                        </Text>
                    </View>
                    <Text className="text-textSecondary text-[13px] mt-1 leading-relaxed">
                        {localized.description}
                    </Text>
                    {localized.actionLabel && item.action_url && (
                        <AnimatedPressable scaleTo={0.92} hapticMode="light"
                            onPress={() => {
                                if (item.type === "update" || item.action_url?.startsWith("/")) {
                                    router.push("/updates");
                                } else if (item.action_url) {
                                    Linking.openURL(item.action_url);
                                }
                            }}
                            className="mt-3 bg-accent px-4 py-1.5 rounded-full self-start"
                            accessibilityRole="button"
                            accessibilityLabel={localized.actionLabel}
                        >
                            <Text className="text-accentForeground font-bold text-xs">
                                {localized.actionLabel}
                            </Text>
                        </AnimatedPressable>
                    )}
                </View>
            </View>
        );
    };

    const renderSection = (title: string, items: NotificationItem[]) => {
        if (items.length === 0) return null;
        return (
            <View key={title} className="mb-5">
                <Text className="text-accent font-bold text-[13px] mb-2.5 ml-2">
                    {title}
                </Text>
                <View className="gap-[2px]">
                    {items.map((item, idx) => renderCard(item, idx, items.length))}
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView className="flex-1 bg-background" style={activeStyle} edges={["top", "bottom"]}>
            <StatusBar style={isDarkMode ? "light" : "dark"} />

            <View className="flex-row items-center justify-between px-6 pt-5 pb-4">
                <View className="flex-row items-center flex-1 mr-3">
                    <AnimatedPressable scaleTo={0.88} hapticMode="light"
                        hitSlop={4}
                        onPress={() => router.back()}
                        className="w-11 h-11 rounded-full bg-surfaceElevated items-center justify-center mr-4"
                        accessibilityRole="button"
                        accessibilityLabel={t("common.actions.goBack")}
                    >
                        <Ionicons name="chevron-back" size={20} color={colors.text} />
                    </AnimatedPressable>
                    <Text
                        className="text-text text-2xl font-black tracking-tight flex-1"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.8}
                    >
                        {t("notifications.title")}
                    </Text>
                </View>
                <AnimatedPressable scaleTo={0.88} hapticMode="light"
                    hitSlop={4}
                    onPress={handleClearAll}
                    disabled={notifications.length === 0}
                    className={`w-11 h-11 rounded-full bg-surfaceElevated items-center justify-center ${notifications.length === 0 ? "opacity-30" : ""
                        }`}
                    accessibilityRole="button"
                    accessibilityLabel={t("notifications.clearAllA11y")}
                >
                    <Ionicons name="trash-outline" size={20} color={colors.textSecondary} />
                </AnimatedPressable>
            </View>

            <ScrollView
                className="flex-1 px-6"
                contentContainerStyle={{
                    flexGrow: 1,
                    paddingBottom: 24,
                }}
                showsVerticalScrollIndicator={false}
            >
                {notifications.length === 0 ? (
                    <View className="flex-1 items-center justify-center py-20">
                        <View className="w-16 h-16 rounded-full bg-surfaceElevated items-center justify-center mb-4">
                            <Ionicons
                                name="notifications-off-outline"
                                size={30}
                                color={colors.textSecondary}
                            />
                        </View>
                        <Text className="text-text font-bold text-lg">{t("notifications.emptyTitle")}</Text>
                        <Text className="text-textSecondary text-sm mt-1">
                            {t("notifications.emptySubtitle")}
                        </Text>
                    </View>
                ) : (
                    <>
                        {renderSection(t("notifications.sections.today"), grouped.today)}
                        {renderSection(t("notifications.sections.yesterday"), grouped.yesterday)}
                        {renderSection(t("notifications.sections.earlier"), grouped.earlier)}
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
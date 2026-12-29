import { SpringPressable } from "@/components/SpringPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { FlashList } from "@shopify/flash-list";
import { Pressable, Text, View } from "react-native";
import { GlobalLoader } from "@/components/GlobalLoader";
import { AppListItem } from "./AppListItem";
import { useTranslation } from "react-i18next";

interface AppListProps {
    installedAppsLength: number;
    filteredApps: any[];
    searchQuery: string;
    setSearchQuery: (text: string) => void;
    selectedApps: string[];
    isSessionActive: boolean;
    handleToggleApp: (packageName: string) => void;
    onShowAllApps?: () => void;
}

export function AppList({
    installedAppsLength,
    filteredApps,
    searchQuery,
    setSearchQuery,
    selectedApps,
    isSessionActive,
    handleToggleApp,
    onShowAllApps
}: AppListProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    if (installedAppsLength === 0) {
        return (
            <View className="py-20 items-center justify-center">
                <GlobalLoader size="large" color={colors.accent} />
                <Text className="text-textSecondary text-sm font-medium mt-3">
                    {t("apps.list.loading")}
                </Text>
            </View>
        );
    }

    if (filteredApps.length === 0) {
        return (
            <View className="py-12 items-center justify-center">
                <View className="w-12 h-12 rounded-2xl bg-surfaceElevated items-center justify-center mb-3">
                    <Ionicons name="apps-outline" size={22} color={colors.textSecondary} />
                </View>
                <Text className="text-text font-bold text-[16px] mb-2">
                    {searchQuery
                        ? t("apps.list.emptySearchTitle")
                        : installedAppsLength > 0
                            ? t("apps.list.emptyBlockedTitle")
                            : t("apps.list.emptySearchTitle")}
                </Text>
                <Text className="text-textSecondary text-sm mt-1 text-center px-4 leading-5">
                    {searchQuery
                        ? t("apps.list.emptySearchBody", { query: searchQuery })
                        : installedAppsLength > 0
                            ? t("apps.list.emptyBlockedBody")
                            : t("apps.list.noAppsDetected")}
                </Text>
                {searchQuery.length > 0 ? (
                    <Pressable
                        onPress={() => setSearchQuery("")}
                        hitSlop={8}
                        className="mt-4 px-5 py-2.5 rounded-full bg-surfaceElevated active:opacity-75"
                        accessibilityRole="button"
                        accessibilityLabel={t("apps.list.clearSearchA11y")}
                    >
                        <Text className="text-text font-bold text-xs">{t("apps.list.clearSearch")}</Text>
                    </Pressable>
                ) : installedAppsLength > 0 && onShowAllApps ? (
                    <SpringPressable
                        animation="pill"
                        hapticMode="light"
                        onPress={onShowAllApps}
                        hitSlop={8}
                        className="mt-4 px-5 py-2.5 rounded-full bg-accent"
                        accessibilityRole="button"
                        accessibilityLabel={t("apps.list.showAllAppsA11y", { defaultValue: "Show all installed apps" })}
                    >
                        <Text className="text-accentForeground font-bold text-sm">
                            {t("apps.list.showAllApps", { defaultValue: "Show All Apps" })}
                        </Text>
                    </SpringPressable>
                ) : null}
            </View>
        );
    }

    return (
        <FlashList
            data={filteredApps}
            keyExtractor={(app) => app.packageName}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
            renderItem={({ item: app, index }) => (
                <AppListItem
                    app={app}
                    isSelected={selectedApps.includes(app.packageName)}
                    onToggle={handleToggleApp}
                    disabled={isSessionActive}
                    isFirst={index === 0}
                    isLast={index === filteredApps.length - 1}
                />
            )}
        />
    );
}

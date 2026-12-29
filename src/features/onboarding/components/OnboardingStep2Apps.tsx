import { SpringPressable } from "@/components/SpringPressable";
import { useTheme } from "@/contexts/ThemeContext";
import { AppListItem } from "@/features/blocklist/components/AppListItem";
import Ionicons from "@expo/vector-icons/Ionicons";
import { FlashList } from "@shopify/flash-list";
import { Pressable, Text, TextInput, View } from "react-native";
import { GlobalLoader } from "@/components/GlobalLoader";
import { useTranslation } from "react-i18next";

interface OnboardingStep2AppsProps {
    searchQuery: string;
    setSearchQuery: (text: string) => void;
    selectedSetSize: number;
    installedAppsLength: number;
    filteredApps: any[];
    selectedSet: Set<string>;
    toggleAppSelection: (packageName: string) => void;
    onSkip: () => void;
    onContinue: () => void;
}

export function OnboardingStep2Apps({
    searchQuery,
    setSearchQuery,
    selectedSetSize,
    installedAppsLength,
    filteredApps,
    selectedSet,
    toggleAppSelection,
    onSkip,
    onContinue
}: OnboardingStep2AppsProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="flex-1 px-6 pt-2 pb-6 justify-between">
            <View className="flex-1">
                <Text className="text-text text-3xl font-black tracking-tight mb-2">
                    {t("onboarding.step2.title")}
                </Text>
                <Text className="text-textSecondary text-sm leading-5 mb-4">
                    {t("onboarding.step2.subtitle")}
                </Text>

                <View className="flex-row items-center bg-surfaceElevated rounded-full px-5 py-3 mb-4">
                    <Ionicons name="search" size={20} color={colors.textSecondary} />
                    <TextInput
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder={t("onboarding.step2.searchPlaceholder")}
                        placeholderTextColor={colors.textMuted}
                        className="flex-1 text-text ml-2.5 text-[15px] py-0 font-medium"
                    />
                    {searchQuery.length > 0 && (
                        <Pressable onPress={() => setSearchQuery("")} hitSlop={8} className="p-1">
                            <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                        </Pressable>
                    )}
                </View>

                <View className="flex-row items-center justify-between mb-2.5 px-2">
                    <Text className="text-accent text-[13px] font-bold">
                        {t("onboarding.step2.installedAppsLabel")}
                    </Text>
                    <Text className="text-textSecondary text-xs font-medium">
                        {t("onboarding.step2.selectedCount", { count: selectedSetSize })}
                    </Text>
                </View>

                {installedAppsLength === 0 ? (
                    <View className="flex-1 items-center justify-center">
                        <GlobalLoader color={colors.accent} size="small" />
                    </View>
                ) : (
                    <FlashList
                        data={filteredApps}
                        extraData={selectedSet}
                        keyExtractor={(item) => item.packageName}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: 16 }}
                        renderItem={({ item, index }) => (
                            <AppListItem
                                app={item}
                                isSelected={selectedSet.has(item.packageName)}
                                onToggle={toggleAppSelection}
                                isFirst={index === 0}
                                isLast={index === filteredApps.length - 1}
                            />
                        )}
                    />
                )}
            </View>

            <View className="pt-3 flex-row gap-3">
                <SpringPressable
                    animation="pill"
                    onPress={onContinue}
                    hapticMode="medium"
                    className="w-full bg-accent py-4 rounded-full items-center justify-center"
                    accessibilityRole="button"
                    accessibilityLabel={t("onboarding.step2.continueA11y")}
                >
                    <Text className="text-accentForeground font-bold text-base">
                        {t("onboarding.step2.continueButton")}
                    </Text>
                </SpringPressable>
            </View>
        </View>
    );
}

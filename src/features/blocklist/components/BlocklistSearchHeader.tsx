import { ButtonGroup } from "@/components/ButtonGroup";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, TextInput, View } from "react-native";
import { useTranslation } from "react-i18next";

interface BlocklistSearchHeaderProps {
    searchQuery: string;
    setSearchQuery: (text: string) => void;
    filterMode: "all" | "guarded";
    setFilterMode: (mode: "all" | "guarded") => void;
    installedAppsCount: number;
    selectedAppsCount: number;
}

export function BlocklistSearchHeader({
    searchQuery,
    setSearchQuery,
    filterMode,
    setFilterMode,
    installedAppsCount,
    selectedAppsCount
}: BlocklistSearchHeaderProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();

    return (
        <View className="px-6 mb-4">
            <View className="flex-row items-center bg-surfaceElevated rounded-full px-5 py-3">
                <Ionicons name="search" size={20} color={colors.textSecondary} />
                <TextInput
                    className="flex-1 ml-2.5 text-text text-[15px] font-medium py-0"
                    placeholder={t("apps.search.placeholder")}
                    placeholderTextColor={colors.textMuted}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="search"
                    accessibilityLabel={t("apps.search.placeholder")}
                />

                {searchQuery.length > 0 && (
                    <Pressable
                        onPress={() => setSearchQuery("")}
                        className="p-1"
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel={t("apps.search.clearA11y")}
                    >
                        <Ionicons name="close-circle" size={18} color={colors.textSecondary} />
                    </Pressable>
                )}
            </View>

            <ButtonGroup
                options={[
                    {
                        value: "all",
                        label: t("apps.search.allFilter", { count: installedAppsCount }),
                        accessibilityLabel: t("apps.search.allFilterA11y"),
                    },
                    {
                        value: "guarded",
                        label: t("apps.search.blockedFilter", { count: selectedAppsCount }),
                        accessibilityLabel: t("apps.search.blockedFilterA11y"),
                    },
                ]}
                value={filterMode}
                onChange={setFilterMode}
                fullWidth={false}
                size="sm"
                className="mt-3.5"
            />
        </View>
    );
}

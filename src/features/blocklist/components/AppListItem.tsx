import { Material3Switch } from "@/components/Material3Switch";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { memo } from "react";
import { Pressable, Text, View } from "react-native";
import { AppInfo } from "../../../../modules/focus-blocker/src/FocusBlockerModule";
import { useTranslation } from "react-i18next";

interface AppListItemProps {
    app: AppInfo;
    isSelected: boolean;
    onToggle: (packageName: string) => void;
    disabled?: boolean;
    isFirst?: boolean;
    isLast?: boolean;
}

export function AppListItemInner({
    app,
    isSelected,
    onToggle,
    disabled,
    isFirst = true,
    isLast = true,
}: AppListItemProps) {
    const { t } = useTranslation();
    const { colors } = useTheme();
    const topRadius = isFirst ? 24 : 6;
    const bottomRadius = isLast ? 24 : 6;

    return (
        <Pressable
            onPress={() => onToggle(app.packageName)}
            disabled={disabled}
            className={`flex-row justify-between items-center p-4 bg-surfaceElevated ${isLast ? "" : "mb-[2px]"} ${disabled ? "opacity-50" : "active:opacity-80"}`}
            style={{
                borderTopLeftRadius: topRadius,
                borderTopRightRadius: topRadius,
                borderBottomLeftRadius: bottomRadius,
                borderBottomRightRadius: bottomRadius,
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={`${app.name}, ${isSelected ? t("apps.list.itemSelectedA11y") : t("apps.list.itemNotBlockedA11y")}`}
            accessibilityHint={t("apps.list.itemHintA11y")}
        >
            <View className="flex-row items-center flex-1 mr-3">
                {app.icon ? (
                    <Image
                        source={{ uri: `data:image/png;base64,${app.icon}` }}
                        style={{ width: 44, height: 44, borderRadius: 12, marginRight: 14 }}
                    />
                ) : (
                    <View className="w-11 h-11 rounded-xl bg-surface items-center justify-center mr-3.5">
                        <Ionicons name="help" size={20} color={colors.textMuted} />
                    </View>
                )}

                <View className="flex-1">
                    <Text className="font-bold text-base text-text" numberOfLines={1}>
                        {app.name}
                    </Text>
                </View>
            </View>

            <View pointerEvents="none">
                <Material3Switch
                    value={isSelected}
                    onValueChange={() => { }}
                />
            </View>
        </Pressable>
    );
}

export const AppListItem = memo(AppListItemInner, (prev, next) => {
    return (
        prev.isSelected === next.isSelected &&
        prev.disabled === next.disabled &&
        prev.isFirst === next.isFirst &&
        prev.isLast === next.isLast &&
        prev.app.packageName === next.app.packageName &&
        prev.onToggle === next.onToggle
    );
});

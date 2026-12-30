import { AnimatedPressable } from "@/components/AnimatedPressable";
import { Material3Switch } from "@/components/Material3Switch";
import { useTheme } from "@/contexts/ThemeContext";
import { useAppStore } from "@/store/useAppStore";
import { Routine } from "@/types/routine";
import {
    formatRoutineDays,
    formatTime12Hour,
    getRoutineDurationMinutes
} from "@/utils/routineScheduler";
import Ionicons from "@expo/vector-icons/Ionicons";
import { memo } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { useTranslation } from "react-i18next";

interface RoutineCardProps {
    routine: Routine;
    disabled?: boolean;
    onToggle: (val: boolean) => void;
    onPress: () => void;
    onDelete: () => void;
}

export function RoutineCardInner({
    routine,
    disabled = false,
    onToggle,
    onPress,
    onDelete
}: RoutineCardProps) {
    const { t } = useTranslation();
    const { colors, isDarkMode } = useTheme();
    const isEnabled = Boolean(routine.is_enabled);
    const isLightActive = !isDarkMode && isEnabled;
    const cardBgClass = isDarkMode
        ? isEnabled
            ? "bg-accentMuted"
            : "bg-surfaceElevated"
        : isEnabled
            ? "bg-accent"
            : "bg-surfaceElevated";
    const cutoutBorderColor = isDarkMode
        ? isEnabled
            ? colors.accentMuted
            : colors.surfaceElevated
        : isEnabled
            ? colors.accent
            : colors.surfaceElevated;
    const chipBgClass = isLightActive ? "bg-surfaceElevated" : "bg-surface";
    const { installedApps } = useAppStore()

    const isCustomBlocklist = Boolean(routine.blocked_apps && routine.blocked_apps.trim().length > 0);
    const customBlockedPackages = isCustomBlocklist ? routine.blocked_apps.split(",") : [];

    const validBlockedPackages = installedApps.filter((app) => customBlockedPackages.includes(app.packageName));
    const displayApps = validBlockedPackages.slice(0, 5);

    const extraCount = Math.max(0, validBlockedPackages.length - 5);

    const formatDurationText = (start: string, end: string) => {
        const mins = getRoutineDurationMinutes(start, end);
        const hours = Math.floor(mins / 60);
        const remainingMins = mins % 60;
        if (hours > 0 && remainingMins > 0) return t("common.time.hoursMinutesShort", { hours, minutes: remainingMins });
        if (hours > 0) return t("common.time.hoursShort", { hours });
        return t("common.time.minutesShort", { minutes: remainingMins });
    };

    return (
        <AnimatedPressable
            onPress={onPress}
            scaleTo={0.98}
            hapticMode="light"
            disabled={disabled}
            className={`rounded-[24px] p-5 mb-3 ${cardBgClass} ${disabled ? "opacity-55" : ""}`}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            accessibilityLabel={t("routines.card.a11y", { name: routine.name })}
        >
            <View className="flex-row items-center justify-between mb-1.5">
                <View className="flex-row items-center flex-1 mr-3">
                    <Text
                        className={`font-bold text-lg mr-2 ${isLightActive ? "text-accentForeground" : "text-text"}`}
                        numberOfLines={1}
                    >
                        {routine.name}
                    </Text>
                    {Boolean(routine.is_strict) && (
                        <View className={`px-2 py-0.5 rounded-md ${isLightActive ? "bg-surfaceElevated" : "bg-accent"}`}>
                            <Text className={`text-[10px] font-bold ${isLightActive ? "text-accent" : "text-accentForeground"}`}>
                                {t("routines.card.strictBadge")}
                            </Text>
                        </View>
                    )}
                </View>

                <Material3Switch
                    value={isEnabled}
                    onValueChange={onToggle}
                    disabled={disabled}
                    inverted={isLightActive}
                    hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
                />
            </View>

            <View>
                <Text className={`font-semibold text-sm ${isLightActive ? "text-accentForeground" : "text-text"}`}>
                    {formatTime12Hour(routine.start_time)} – {formatTime12Hour(routine.end_time)}
                </Text>
                <Text
                    className={`text-xs mt-0.5 font-medium ${isLightActive ? "text-accentForeground" : "text-textSecondary"}`}
                    style={isLightActive ? { opacity: 0.85 } : undefined}
                >
                    {formatRoutineDays(routine.days_of_week)} · {formatDurationText(routine.start_time, routine.end_time)}
                </Text>
            </View>

            <View className="flex-row items-center justify-between mt-3.5">
                <View className="flex-1 mr-3">
                    {isCustomBlocklist && displayApps.length > 0 ? (
                        <View className="flex-row items-center">
                            {displayApps.map((app, index) => (
                                <View key={app.packageName}
                                    className={`w-6 h-6 rounded-full ${chipBgClass} border overflow-hidden items-center justify-center`}
                                    style={{
                                        borderColor: cutoutBorderColor,
                                        marginLeft: index > 0 ? -8 : 0,
                                        zIndex: 10 - index,
                                    }}
                                >
                                    {app.icon ? (
                                        <Image
                                            source={{ uri: `data:image/png;base64,${app.icon}` }}
                                            className="w-full h-full rounded-full"
                                        />
                                    ) : (
                                        <Text className="text-textSecondary font-bold" style={{ fontSize: 10 }}>
                                            {app.name?.charAt(0).toUpperCase() || "?"}
                                        </Text>
                                    )}
                                </View>
                            ))}
                            {extraCount > 0 && (
                                <View
                                    className={`w-6 h-6 rounded-full ${chipBgClass} border items-center justify-center`}
                                    style={{
                                        borderColor: cutoutBorderColor,
                                        marginLeft: -8,
                                        zIndex: 0,
                                    }}
                                >
                                    <Text className="text-textSecondary font-bold" style={{ fontSize: 10 }}>
                                        +{extraCount}
                                    </Text>
                                </View>
                            )}
                        </View>
                    ) : (
                        <View className="flex-row items-center">
                            <Ionicons
                                name="shield-checkmark-outline"
                                size={13}
                                color={isLightActive ? colors.accentForeground : colors.textSecondary}
                                style={{ marginRight: 5, opacity: isLightActive ? 0.85 : 1 }}
                            />
                            <Text
                                className={`text-xs font-medium ${isLightActive ? "text-accentForeground" : "text-textSecondary"}`}
                                style={isLightActive ? { opacity: 0.85 } : undefined}
                            >
                                {t("routines.card.defaultBlocklist", { defaultValue: "Default Blocked Apps" })}
                            </Text>
                        </View>
                    )}
                </View>

                <Pressable
                    onPress={onDelete}
                    hitSlop={12}
                    className="p-1.5 -mr-1.5 active:opacity-60"
                    disabled={disabled}
                    accessibilityState={{ disabled }}
                    accessibilityRole="button"
                    accessibilityLabel={t("routines.card.deleteA11y")}
                >
                    <Ionicons
                        name="trash-outline"
                        size={18}
                        color={isLightActive ? colors.accentForeground : isEnabled ? colors.textSecondary : colors.textMuted}
                    />
                </Pressable>
            </View>
        </AnimatedPressable>
    );
}

export const RoutineCard = memo(RoutineCardInner, (prev, next) => {
    return (
        prev.disabled === next.disabled &&
        prev.routine.id === next.routine.id && prev.routine.is_enabled === next.routine.is_enabled && prev.routine.name === next.routine.name && prev.routine.is_strict === next.routine.is_strict && prev.routine.start_time === next.routine.start_time && prev.routine.end_time === next.routine.end_time && prev.routine.days_of_week === next.routine.days_of_week && prev.routine.blocked_apps === next.routine.blocked_apps
    )
})
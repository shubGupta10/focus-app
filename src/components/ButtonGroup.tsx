import { SpringPressable } from "@/components/SpringPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Text, View } from "react-native";

export interface ButtonGroupOption<T extends string> {
    value: T;
    label: string;
    icon?: keyof typeof Ionicons.glyphMap;
    accessibilityLabel?: string;
}

interface ButtonGroupProps<T extends string> {
    options: readonly ButtonGroupOption<T>[];
    value: T;
    onChange: (value: T) => void;
    inactiveSurface?: "surface" | "surfaceElevated";
    fullWidth?: boolean;
    iconSize?: number;
    role?: "button" | "tab";
    size?: "sm" | "md";
    className?: string;
}

export function ButtonGroup<T extends string>({
    options,
    value,
    onChange,
    inactiveSurface = "surfaceElevated",
    fullWidth = true,
    iconSize = 16,
    role = "button",
    size = "md",
    className = "",
}: ButtonGroupProps<T>) {
    const { colors } = useTheme();
    const inactiveBg =
        inactiveSurface === "surface" ? colors.surface : colors.surfaceElevated;
    const itemPadding = size === "sm" ? "px-4 py-2.5" : "py-3 px-2";
    const baseLabelClass = size === "sm" ? "text-xs font-bold" : "text-sm";

    return (
        <View
            className={`flex-row items-center gap-[2px] ${fullWidth ? "w-full" : ""} ${className}`}
        >
            {options.map((option, index) => {
                const isActive = option.value === value;
                const isFirst = index === 0;
                const isLast = index === options.length - 1;
                const contentColor = isActive
                    ? colors.accentForeground
                    : colors.textSecondary;

                return (
                    <SpringPressable
                        key={option.value}
                        animation="segment"
                        hapticMode="light"
                        onPress={() => onChange(option.value)}
                        className={`${fullWidth ? "flex-1" : ""} ${itemPadding} flex-row items-center justify-center`}
                        style={{
                            backgroundColor: isActive ? colors.accent : inactiveBg,
                            borderTopLeftRadius: isActive || isFirst ? 24 : 6,
                            borderBottomLeftRadius: isActive || isFirst ? 24 : 6,
                            borderTopRightRadius: isActive || isLast ? 24 : 6,
                            borderBottomRightRadius: isActive || isLast ? 24 : 6,
                        }}
                        accessibilityRole={role}
                        accessibilityState={{ selected: isActive }}
                        accessibilityLabel={option.accessibilityLabel ?? option.label}
                    >
                        {option.icon && (
                            <Ionicons
                                name={option.icon}
                                size={iconSize}
                                color={contentColor}
                                style={{ marginRight: 6 }}
                            />
                        )}
                        <Text
                            className={`${baseLabelClass} ${
                                size === "md"
                                    ? isActive
                                        ? "font-bold"
                                        : "font-medium"
                                    : ""
                            }`}
                            style={{ color: contentColor }}
                            numberOfLines={1}
                        >
                            {option.label}
                        </Text>
                    </SpringPressable>
                );
            })}
        </View>
    );
}

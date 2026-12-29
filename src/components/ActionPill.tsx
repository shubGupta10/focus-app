import { AnimatedPressable } from "@/components/AnimatedPressable";
import { PressPreset, SpringPressable } from "@/components/SpringPressable";
import { useTheme } from "@/contexts/ThemeContext";
import Ionicons from "@expo/vector-icons/Ionicons";
import { ReactNode } from "react";
import { Insets, StyleProp, Text, ViewStyle } from "react-native";

interface ActionPillProps {
    label: string;
    onPress: () => void;
    leftIcon?: ReactNode;
    showChevron?: boolean;
    chevronSize?: number;
    animation?: PressPreset;
    hapticMode?: "light" | "medium" | "heavy" | "success" | "error" | "none";
    scaleTo?: number;
    hitSlop?: Insets | number;
    accessibilityLabel?: string;
    className?: string;
    labelClassName?: string;
    style?: StyleProp<ViewStyle>;
}

export function ActionPill({
    label,
    onPress,
    leftIcon,
    showChevron = false,
    chevronSize = 14,
    animation,
    hapticMode = "light",
    scaleTo,
    hitSlop,
    accessibilityLabel,
    className = "",
    labelClassName = "text-text font-semibold text-[13px] shrink",
    style,
}: ActionPillProps) {
    const { colors } = useTheme();
    const content = (
        <>
            {leftIcon}
            <Text className={labelClassName} numberOfLines={1}>
                {label}
            </Text>
            {showChevron && (
                <Ionicons
                    name="chevron-forward"
                    size={chevronSize}
                    color={colors.textSecondary}
                    style={{ marginLeft: 4, marginTop: 1 }}
                />
            )}
        </>
    );

    if (animation) {
        return (
            <SpringPressable
                onPress={onPress}
                animation={animation}
                hapticMode={hapticMode}
                scaleTo={scaleTo}
                hitSlop={hitSlop}
                accessibilityRole="button"
                accessibilityLabel={accessibilityLabel ?? label}
                className={`bg-surfaceElevated rounded-full overflow-hidden flex-row items-center justify-center ${className}`}
                style={style}
            >
                {content}
            </SpringPressable>
        );
    }

    return (
        <AnimatedPressable
            onPress={onPress}
            hapticMode={hapticMode}
            scaleTo={scaleTo ?? 0.96}
            hitSlop={hitSlop}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            className={`bg-surfaceElevated rounded-full overflow-hidden flex-row items-center justify-center ${className}`}
            style={style}
        >
            {content}
        </AnimatedPressable>
    );
}

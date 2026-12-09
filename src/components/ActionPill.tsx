import { AnimatedPressable } from "@/components/AnimatedPressable";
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
    hapticMode = "light",
    scaleTo = 0.96,
    hitSlop,
    accessibilityLabel,
    className = "",
    labelClassName = "text-text font-semibold text-[13px] shrink",
    style,
}: ActionPillProps) {
    const { colors } = useTheme();

    return (
        <AnimatedPressable
            onPress={onPress}
            hapticMode={hapticMode}
            scaleTo={scaleTo}
            hitSlop={hitSlop}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel ?? label}
            className={`bg-surfaceElevated border border-border rounded-full overflow-hidden flex-row items-center justify-center shadow-sm ${className}`}
            style={[
                {
                    elevation: 2,
                    shadowColor: "#000",
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.05,
                    shadowRadius: 6,
                },
                style,
            ]}
        >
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
        </AnimatedPressable>
    );
}

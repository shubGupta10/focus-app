import { useTheme } from '@/contexts/ThemeContext';
import { useEffect } from 'react';
import { Insets, Pressable } from 'react-native';
import Animated, {
    clamp,
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
    withTiming,
} from 'react-native-reanimated';

interface Material3SwitchProps {
    value: boolean;
    onValueChange: (val: boolean) => void;
    disabled?: boolean;
    hitSlop?: Insets | number;
    inverted?: boolean;
}

export function Material3Switch({ value, onValueChange, disabled, hitSlop, inverted = false }: Material3SwitchProps) {
    const { colors, switchColors } = useTheme();
    const progress = useSharedValue(value ? 1 : 0);
    const activeTrackColor = inverted ? colors.accentForeground : switchColors.trackActive;
    const activeThumbColor = inverted ? colors.accent : switchColors.thumbActive;

    useEffect(() => {
        progress.value = withSpring(value ? 1 : 0, {
            mass: 1,
            damping: 15,
            stiffness: 120,
            overshootClamping: false,
        });
    }, [progress, value]);

    const trackStyle = useAnimatedStyle(() => {
        const clamped = clamp(progress.value, 0, 1);
        return {
            backgroundColor: interpolateColor(
                clamped,
                [0, 1],
                [switchColors.trackInactive, activeTrackColor]
            ),
        };
    });

    const thumbStyle = useAnimatedStyle(() => {
        const clamped = clamp(progress.value, 0, 1);
        const size = value ? 24 : 16;
        const margin = value ? 4 : 8;
        const translateX = progress.value * (52 - size - (margin * 2));

        return {
            width: withTiming(size, { duration: 150 }),
            height: withTiming(size, { duration: 150 }),
            transform: [{ translateX }],
            backgroundColor: interpolateColor(
                clamped,
                [0, 1],
                [switchColors.thumbInactive, activeThumbColor]
            ),
            left: margin,
        };
    });

    return (
        <Pressable
            onPress={() => !disabled && onValueChange(!value)}
            hitSlop={hitSlop}
            accessibilityRole='switch'
            accessibilityState={{ checked: value, disabled: !!disabled }}
            style={[{ width: 52, height: 32, justifyContent: 'center' }, disabled ? { opacity: 0.5 } : {}]}
        >
            <Animated.View
                style={[{ width: 52, height: 32, borderRadius: 16, position: 'absolute' }, trackStyle]}
            />
            <Animated.View
                style={[{ borderRadius: 12, position: 'absolute', left: 0 }, thumbStyle]}
            />
        </Pressable>
    );
}
